"""Standalone CI verification gate: scope-aware AST check, control chars, BAT/PS1 rules, sidecar parity & manifest check."""

from __future__ import annotations

import ast
import builtins
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import Sequence
import zipfile

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from build_pack import build_pack  # noqa: E402
from economy_sim import run_economy_simulation  # noqa: E402
from gen_symbol_map import build_symbol_map_markdown  # noqa: E402
from unittest import mock as _umock  # noqa: E402
from utils import (  # noqa: E402
    PACK_ROOT,
    _normalized_charter_bytes,
    configure_utf8_stdio,
    get_tool_cache_dir,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_json_utf8,
)

_CTRL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")

_BUILTIN_NAMES: set[str] = set(dir(builtins)) | {
    "__file__",
    "__name__",
    "__doc__",
    "__package__",
    "__spec__",
    "__annotations__",
}


def _collect_assigned_names(node: ast.AST) -> set[str]:
    names: set[str] = set()
    if isinstance(node, ast.Name):
        names.add(node.id)
    elif isinstance(node, (ast.Tuple, ast.List)):
        for elt in node.elts:
            names.update(_collect_assigned_names(elt))
    elif isinstance(node, ast.Starred):
        names.update(_collect_assigned_names(node.value))
    return names


def _collect_stmt_defs(stmts: list[ast.stmt], target: set[str]) -> None:
    """Collect module/block-level definitions recursively across if/try/for/with blocks."""
    for stmt in stmts:
        if isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            target.add(stmt.name)
        elif isinstance(stmt, ast.Import):
            for alias in stmt.names:
                target.add(alias.asname or alias.name.split(".")[0])
        elif isinstance(stmt, ast.ImportFrom):
            for alias in stmt.names:
                if alias.name != "*":
                    target.add(alias.asname or alias.name)
        elif isinstance(stmt, ast.Assign):
            for t in stmt.targets:
                target.update(_collect_assigned_names(t))
        elif isinstance(stmt, ast.AnnAssign):
            target.update(_collect_assigned_names(stmt.target))
        elif isinstance(stmt, ast.For):
            target.update(_collect_assigned_names(stmt.target))
            _collect_stmt_defs(stmt.body + stmt.orelse, target)
        elif isinstance(stmt, ast.While):
            _collect_stmt_defs(stmt.body + stmt.orelse, target)
        elif isinstance(stmt, ast.If):
            _collect_stmt_defs(stmt.body + stmt.orelse, target)
        elif isinstance(stmt, ast.With):
            for item in stmt.items:
                if item.optional_vars is not None:
                    target.update(_collect_assigned_names(item.optional_vars))
            _collect_stmt_defs(stmt.body, target)
        elif isinstance(stmt, ast.Try):
            _collect_stmt_defs(stmt.body + stmt.orelse + stmt.finalbody, target)
            for h in stmt.handlers:
                if h.name:
                    target.add(h.name)
                _collect_stmt_defs(h.body, target)


def scan_undefined_symbols(tree: ast.Module) -> list[tuple[int, str]]:
    """Run scope-aware AST check for undefined symbols in a Python module."""
    global_names: set[str] = set(_BUILTIN_NAMES)
    _collect_stmt_defs(tree.body, global_names)
    errors: list[tuple[int, str]] = []

    class ScopeChecker(ast.NodeVisitor):
        def __init__(self, scopes: list[set[str]]) -> None:
            self.scopes = scopes

        def is_defined(self, name: str) -> bool:
            return any(name in s for s in self.scopes)

        def visit_Name(self, node: ast.Name) -> None:
            if isinstance(node.ctx, ast.Load) and not self.is_defined(node.id):
                errors.append((node.lineno, node.id))

        def _visit_func(self, node: ast.FunctionDef | ast.AsyncFunctionDef) -> None:
            local: set[str] = set()
            for arg in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
                local.add(arg.arg)
            if node.args.vararg:
                local.add(node.args.vararg.arg)
            if node.args.kwarg:
                local.add(node.args.kwarg.arg)

            class LocalCollector(ast.NodeVisitor):
                def visit_FunctionDef(self, n: ast.FunctionDef) -> None:
                    local.add(n.name)

                def visit_AsyncFunctionDef(self, n: ast.AsyncFunctionDef) -> None:
                    local.add(n.name)

                def visit_ClassDef(self, n: ast.ClassDef) -> None:
                    local.add(n.name)

                def visit_Assign(self, n: ast.Assign) -> None:
                    for t in n.targets:
                        local.update(_collect_assigned_names(t))

                def visit_AnnAssign(self, n: ast.AnnAssign) -> None:
                    local.update(_collect_assigned_names(n.target))

                def visit_AugAssign(self, n: ast.AugAssign) -> None:
                    local.update(_collect_assigned_names(n.target))

                def visit_For(self, n: ast.For) -> None:
                    local.update(_collect_assigned_names(n.target))
                    self.generic_visit(n)

                def visit_AsyncFor(self, n: ast.AsyncFor) -> None:
                    local.update(_collect_assigned_names(n.target))
                    self.generic_visit(n)

                def visit_With(self, n: ast.With) -> None:
                    for item in n.items:
                        if item.optional_vars is not None:
                            local.update(_collect_assigned_names(item.optional_vars))
                    self.generic_visit(n)

                def visit_ExceptHandler(self, n: ast.ExceptHandler) -> None:
                    if n.name:
                        local.add(n.name)
                    self.generic_visit(n)

                def visit_Import(self, n: ast.Import) -> None:
                    for a in n.names:
                        local.add(a.asname or a.name.split(".")[0])

                def visit_ImportFrom(self, n: ast.ImportFrom) -> None:
                    for a in n.names:
                        local.add(a.asname or a.name)

                def visit_NamedExpr(self, n: ast.NamedExpr) -> None:
                    if isinstance(n.target, ast.Name):
                        local.add(n.target.id)
                    self.generic_visit(n)

            for stmt in node.body:
                LocalCollector().visit(stmt)

            for d in node.args.defaults + [x for x in node.args.kw_defaults if x is not None]:
                self.visit(d)
            for dec in node.decorator_list:
                self.visit(dec)
            if node.returns is not None:
                self.visit(node.returns)

            inner = ScopeChecker(self.scopes + [local])
            for stmt in node.body:
                inner.visit(stmt)

        def visit_FunctionDef(self, node: ast.FunctionDef) -> None:
            self._visit_func(node)

        def visit_AsyncFunctionDef(self, node: ast.AsyncFunctionDef) -> None:
            self._visit_func(node)

        def visit_Lambda(self, node: ast.Lambda) -> None:
            local: set[str] = set()
            for arg in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
                local.add(arg.arg)
            if node.args.vararg:
                local.add(node.args.vararg.arg)
            if node.args.kwarg:
                local.add(node.args.kwarg.arg)
            ScopeChecker(self.scopes + [local]).visit(node.body)

        def _visit_comp(
            self,
            node: ast.ListComp | ast.SetComp | ast.GeneratorExp | ast.DictComp,
            elts: list[ast.AST],
        ) -> None:
            local: set[str] = set()
            for gen in node.generators:
                self.visit(gen.iter)
                local.update(_collect_assigned_names(gen.target))
                inner = ScopeChecker(self.scopes + [local])
                for cond in gen.ifs:
                    inner.visit(cond)
            inner = ScopeChecker(self.scopes + [local])
            for elt in elts:
                inner.visit(elt)

        def visit_ListComp(self, node: ast.ListComp) -> None:
            self._visit_comp(node, [node.elt])

        def visit_SetComp(self, node: ast.SetComp) -> None:
            self._visit_comp(node, [node.elt])

        def visit_GeneratorExp(self, node: ast.GeneratorExp) -> None:
            self._visit_comp(node, [node.elt])

        def visit_DictComp(self, node: ast.DictComp) -> None:
            self._visit_comp(node, [node.key, node.value])

        def visit_ClassDef(self, node: ast.ClassDef) -> None:
            for base in node.bases:
                self.visit(base)
            for kw in node.keywords:
                self.visit(kw.value)
            for dec in node.decorator_list:
                self.visit(dec)
            class_scope: set[str] = set()
            _collect_stmt_defs(node.body, class_scope)
            inner = ScopeChecker(self.scopes + [class_scope])
            for stmt in node.body:
                inner.visit(stmt)

    ScopeChecker([global_names]).visit(tree)
    return errors


def _check_python_ast_file(py_path: Path) -> list[str]:
    src = read_utf8(py_path)
    tree = ast.parse(src, filename=str(py_path))
    undef = scan_undefined_symbols(tree)
    return [f"{py_path.name}:{lineno}: undefined symbol '{name}'" for lineno, name in undef]


def _sha1_file(path: Path) -> str:
    h = hashlib.sha1()
    with open(win_long_path(path), "rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest().lower()


def _check_control_chars() -> list[str]:
    ctrl_errs: list[str] = []
    targets: list[Path] = []
    allowed_suffixes = {".js", ".json", ".snbt", ".py", ".ps1", ".bat", ".toml", ".yml", ".yaml", ".txt"}

    for root_dir in (
        PACK_ROOT / "01_blueprint",
        TOOLS_DIR,
        PACK_ROOT / "tests_e2e" / "probes",
        PACK_ROOT / ".github" / "workflows",
    ):
        if not os.path.isdir(win_long_path(root_dir)):
            continue
        for fp in sorted(root_dir.rglob("*")):
            if "__pycache__" in fp.parts or not os.path.isfile(win_long_path(fp)):
                continue
            if fp.suffix.lower() in allowed_suffixes:
                targets.append(fp)

    for fp in sorted(PACK_ROOT.iterdir()):
        if os.path.isfile(win_long_path(fp)) and (
            fp.suffix.lower() in {".ps1", ".bat"} or fp.name == "00_pack_charter.json"
        ):
            targets.append(fp)

    for fp in targets:
        raw = read_utf8(fp)
        if _CTRL_CHAR_RE.search(raw):
            bad = [ord(m.group(0)) for m in _CTRL_CHAR_RE.finditer(raw)]
            ctrl_errs.append(f"{fp}: control chars {bad[:5]}")
    return ctrl_errs


def _check_bat_and_ps1_compliance() -> list[str]:
    errs: list[str] = []
    bat_files: list[Path] = []
    ps1_files: list[Path] = []

    for fp in sorted(PACK_ROOT.iterdir()):
        if not os.path.isfile(win_long_path(fp)):
            continue
        if fp.suffix.lower() == ".bat":
            bat_files.append(fp)
        elif fp.suffix.lower() == ".ps1":
            ps1_files.append(fp)

    for root_dir in (TOOLS_DIR, PACK_ROOT / "01_blueprint" / "sidecars"):
        if not os.path.isdir(win_long_path(root_dir)):
            continue
        for fp in sorted(root_dir.rglob("*")):
            if not os.path.isfile(win_long_path(fp)):
                continue
            if fp.suffix.lower() == ".bat":
                bat_files.append(fp)
            elif fp.suffix.lower() == ".ps1":
                ps1_files.append(fp)

    for bf in bat_files:
        with open(win_long_path(bf), "rb") as fh:
            raw_bytes = fh.read()
        try:
            text = raw_bytes.decode("ascii")
        except UnicodeDecodeError as exc:
            errs.append(f"{bf}: .bat contains non-ASCII byte ({exc})")
            continue
        if raw_bytes.count(b"\n") != raw_bytes.count(b"\r\n"):
            errs.append(f"{bf}: .bat must use CRLF line endings exclusively")
        if re.search(r"2\s*>\s*nul", text, re.IGNORECASE):
            errs.append(f"{bf}: .bat must not use '2>nul'")

    for pf in ps1_files:
        text = read_utf8(pf)
        if not re.search(r"\$ErrorActionPreference\s*=\s*['\"]Continue['\"]", text):
            errs.append(f"{pf}: .ps1 missing \"$ErrorActionPreference = 'Continue'\"")
        if re.search(r"2\s*>\s*\$null", text, re.IGNORECASE):
            errs.append(f"{pf}: .ps1 must not use '2>$null'")
        for lineno, line in enumerate(text.splitlines(), 1):
            stripped = line.strip()
            if stripped.startswith("#"):
                continue
            if re.search(r"\bTest-Path\b", stripped) and not re.search(r"-LiteralPath\b", stripped):
                errs.append(f"{pf}:{lineno}: Test-Path must use -LiteralPath")

    return errs


def _collect_sidecar_mixin_targets() -> set[str]:
    """Collect Mixin target class internal names (e.g. dev/su5ed/mffs/block/ProjectorBlock.class) from sidecar."""
    targets: set[str] = set()
    sidecar_dir = PACK_ROOT / "01_blueprint" / "sidecars" / "starfall_structurize_bridge"
    mixins_json = sidecar_dir / "starfall_structurize_bridge.mixins.json"
    if not os.path.isfile(win_long_path(mixins_json)):
        return targets
    cfg = read_json_utf8(mixins_json)
    pkg = str(cfg.get("package") or "com.starfall.bridge.mixin").replace(".", "/")
    mixin_names: list[str] = []
    for k in ("mixins", "server", "client"):
        vals = cfg.get(k) or []
        if isinstance(vals, list):
            mixin_names.extend(str(v) for v in vals)
    src_root = sidecar_dir / "src"
    for m_name in mixin_names:
        java_path = src_root / pkg / f"{m_name}.java"
        if not os.path.isfile(win_long_path(java_path)):
            continue
        src = read_utf8(java_path)
        imports = {cls_name: pkg_name for pkg_name, cls_name in re.findall(r"import\s+([A-Za-z0-9_.]+)\.([A-Za-z0-9_]+)\s*;", src)}
        for cls_tok in re.findall(r"@Mixin\s*\([^)]*?\b([A-Za-z0-9_.]+)\.class", src, re.S):
            if "." in cls_tok:
                fqcn = cls_tok
            elif cls_tok in imports:
                fqcn = f"{imports[cls_tok]}.{cls_tok}"
            else:
                continue
            targets.add(fqcn.replace(".", "/") + ".class")
    return targets


_SAFE_NON_LIGHT_CAPABILITY_BLOCKS: set[str] = {
    "com/simibubi/create/content/fluids/tank/FluidTankBlock.class",
}


def _find_javap_exe() -> str | None:
    localappdata = os.environ.get("LOCALAPPDATA", "").strip()
    if localappdata:
        cand = Path(localappdata) / "Programs" / "EclipseAdoptium" / "jdk-21" / "bin" / ("javap.exe" if os.name == "nt" else "javap")
        if os.path.isfile(win_long_path(cand)):
            return str(cand)
    return shutil.which("javap")


def _get_light_emission_calls_unsafe(jar_path: Path, entry_class: str) -> bool:
    javap = _find_javap_exe()
    if not javap:
        return entry_class not in _SAFE_NON_LIGHT_CAPABILITY_BLOCKS
    fqcn = entry_class[:-len(".class")].replace("/", ".")
    proc = subprocess.run(
        [javap, "-c", "-p", "-cp", str(jar_path), fqcn],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=30,
    )
    if proc.returncode != 0:
        return entry_class not in _SAFE_NON_LIGHT_CAPABILITY_BLOCKS
    in_method = False
    method_lines: list[str] = []
    for ln in proc.stdout.splitlines():
        if not in_method:
            if "getLightEmission(" in ln and not ln.strip().startswith("//"):
                in_method = True
                method_lines.append(ln)
        else:
            if not ln.strip():
                break
            method_lines.append(ln)
    body = "\n".join(method_lines)
    return ("getCapability" in body) or ("getChunk" in body)


def _check_mod_light_thread_deadlocks() -> dict[str, int]:
    """Scan KubeJS-referenced mod jars for block classes calling getCapability/getChunk inside getLightEmission."""
    kubejs_root = PACK_ROOT / "01_blueprint" / "manual_overrides" / "kubejs"
    namespaces: set[str] = set()
    if os.path.isdir(win_long_path(kubejs_root)):
        for sub in ("server_scripts", "startup_scripts"):
            sub_dir = kubejs_root / sub
            if not os.path.isdir(win_long_path(sub_dir)):
                continue
            for js_file in sorted(sub_dir.rglob("*.js")):
                txt = read_utf8(js_file)
                for ns in re.findall(r"""["']([a-z0-9_]+):[a-z0-9_./-]+["']""", txt):
                    if ns not in ("minecraft", "starfall_bastion", "forge", "neoforge", "c"):
                        namespaces.add(ns)

    mixin_targets = _collect_sidecar_mixin_targets()
    mods_dir = PACK_ROOT / "03_instance" / "server" / "mods"
    if not os.path.isdir(win_long_path(mods_dir)):
        return {"jars_scanned": 0, "guarded": len(mixin_targets), "unguarded": 0}

    jar_files = [
        jp
        for jp in sorted(mods_dir.glob("*.jar"))
        if not jp.name.lower().startswith("starfall_structurize_bridge")
    ]
    sig_h = hashlib.sha256()
    sig_h.update(("ns=" + ",".join(sorted(namespaces)) + "\n").encode("utf-8"))
    sig_h.update(("mx=" + ",".join(sorted(mixin_targets)) + "\n").encode("utf-8"))
    for jp in jar_files:
        try:
            st = os.stat(win_long_path(jp))
            sig_h.update(f"J:{jp.name}:{st.st_size}:{st.st_mtime_ns}\n".encode("utf-8"))
        except OSError:
            pass
    scan_sig = sig_h.hexdigest()
    cache_p = get_tool_cache_dir(PACK_ROOT) / "light_deadlock_cache.json"
    if os.path.isfile(win_long_path(cache_p)):
        try:
            cached = read_json_utf8(cache_p)
            if isinstance(cached, dict) and cached.get("sig") == scan_sig and cached.get("unguarded") == []:
                res_c = dict(cached.get("result") or {})
                res_c["cached"] = True
                return res_c
        except Exception:
            pass

    scanned = 0
    guarded = 0
    unguarded: list[str] = []
    for jar_path in jar_files:
        try:
            with zipfile.ZipFile(win_long_path(jar_path), "r") as zf:
                names = zf.namelist()
                jar_modids: set[str] = set()
                for meta_name in ("META-INF/neoforge.mods.toml", "META-INF/mods.toml"):
                    if meta_name in names:
                        meta_txt = zf.read(meta_name).decode("utf-8", errors="replace")
                        jar_modids.update(re.findall(r'modId\s*=\s*["\']([a-z0-9_]+)["\']', meta_txt))
                if not jar_modids:
                    jar_modids.add(jar_path.stem.split("-")[0].lower())
                if not (jar_modids & namespaces):
                    continue
                scanned += 1
                for entry in names:
                    if not entry.endswith(".class"):
                        continue
                    norm_entry = entry.replace("\\", "/")
                    if "/block/" not in f"/{norm_entry}" and not norm_entry.endswith("Block.class"):
                        continue
                    raw = zf.read(entry)
                    if b"getLightEmission" in raw and (b"getCapability" in raw or b"getChunk" in raw):
                        if not _get_light_emission_calls_unsafe(jar_path, norm_entry):
                            continue
                        if norm_entry in mixin_targets:
                            guarded += 1
                        else:
                            unguarded.append(f"{jar_path.name}::{norm_entry}")
        except zipfile.BadZipFile:
            continue

    if unguarded:
        raise RuntimeError(
            "Potential ScalableLux lighting-thread AB-BA deadlock (getLightEmission calls getCapability/getChunk without sidecar Mixin guard): "
            + ", ".join(unguarded)
        )
    out_res = {"jars_scanned": scanned, "guarded": guarded, "unguarded": 0}
    try:
        write_json_utf8(cache_p, {"sig": scan_sig, "unguarded": unguarded, "result": out_res})
    except Exception:
        pass
    return out_res


def _check_clean_checkout_and_fingerprint_guards(sym_actual: str) -> None:
    """Enforce Linux/clean-checkout SYMBOL_MAP parity, cross-platform Path sort keys, and version-agnostic charter hashing."""
    orig_isfile = os.path.isfile
    orig_isdir = os.path.isdir

    def _no_inst_isfile(p: str | os.PathLike[str]) -> bool:
        if "03_instance" in os.fspath(p).replace("\\", "/").split("/"):
            return False
        return orig_isfile(p)

    def _no_inst_isdir(p: str | os.PathLike[str]) -> bool:
        if "03_instance" in os.fspath(p).replace("\\", "/").split("/"):
            return False
        return orig_isdir(p)

    with _umock.patch("os.path.isfile", side_effect=_no_inst_isfile), _umock.patch(
        "os.path.isdir", side_effect=_no_inst_isdir
    ):
        clean_sym = build_symbol_map_markdown(PACK_ROOT)
    if clean_sym != sym_actual:
        raise RuntimeError(
            "Clean-checkout SYMBOL_MAP.md mismatch (gen_symbol_map.py differs when gitignored 03_instance/ is absent on Linux CI)"
        )

    # Guard against bare sorted(<expr>.rglob/glob/iterdir(...)) without explicit key= in deterministic symbol extractor
    gen_sym_p = TOOLS_DIR / "gen_symbol_map.py"
    gen_tree = ast.parse(read_utf8(gen_sym_p), filename=str(gen_sym_p))
    for node in ast.walk(gen_tree):
        if (
            isinstance(node, ast.Call)
            and isinstance(node.func, ast.Name)
            and node.func.id == "sorted"
            and node.args
        ):
            arg0 = node.args[0]
            has_key = any(kw.arg == "key" for kw in node.keywords)
            if (
                not has_key
                and isinstance(arg0, ast.Call)
                and isinstance(arg0.func, ast.Attribute)
                and arg0.func.attr in ("rglob", "glob", "iterdir")
            ):
                raise RuntimeError(
                    f"gen_symbol_map.py:{node.lineno}: bare sorted(*.{arg0.func.attr}(...)) without cross-platform key= "
                    "(WindowsPath is case-insensitive while PosixPath on Linux CI is case-sensitive)"
                )

    # Guard that bumping charter['version'] never alters _normalized_charter_bytes
    charter_p = PACK_ROOT / "00_pack_charter.json"
    base_norm = _normalized_charter_bytes(charter_p)
    fake_charter = dict(read_json_utf8(charter_p))
    fake_charter["version"] = "99.88.77"
    with _umock.patch("utils.read_json_utf8", return_value=fake_charter):
        bumped_norm = _normalized_charter_bytes(charter_p)
    if base_norm != bumped_norm:
        raise RuntimeError("_normalized_charter_bytes changed on version-only bump!")


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    # 1. Scope-aware AST undefined-symbol scan on tools/**/*.py and sidecar build_sidecar.py
    py_targets = [p for p in sorted(TOOLS_DIR.rglob("*.py")) if "__pycache__" not in p.parts]
    sidecar_build = PACK_ROOT / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "build_sidecar.py"
    if os.path.isfile(win_long_path(sidecar_build)):
        py_targets.append(sidecar_build)

    ast_errs: list[str] = []
    for py_file in py_targets:
        ast_errs.extend(_check_python_ast_file(py_file))
    if ast_errs:
        raise RuntimeError(f"AST check errors: {ast_errs}")

    # 2. Control character scan across blueprint, tools, root scripts, and workflows
    ctrl_errs = _check_control_chars()
    if ctrl_errs:
        raise RuntimeError(f"Control character check failed: {ctrl_errs}")

    # 3. Rule 3 BAT / PS1 compliance
    script_errs = _check_bat_and_ps1_compliance()
    if script_errs:
        raise RuntimeError(f"BAT/PS1 compliance check failed: {script_errs}")

    # 4. Run build_pack & economy_sim first (auto-rebuilds sidecar when local Java sources changed, lints KubeJS & generates SYMBOL_MAP.md)
    build_res = build_pack("2026_Starfall_Bastion")
    econ_res = run_economy_simulation("2026_Starfall_Bastion")
    if not econ_res.get("ok"):
        raise RuntimeError(f"Economy sim failed: {econ_res}")

    # 5. Validate mod_list.json (_notes.total_mods, URLs, hashes) & extras_list.json
    mod_list_data = read_json_utf8(PACK_ROOT / "01_blueprint" / "mod_list.json")
    mods = mod_list_data.get("mods", [])
    assert mods, "Empty mod_list.json"
    notes_total = (mod_list_data.get("_notes") or {}).get("total_mods")
    assert notes_total == len(mods), f"mod_list.json _notes.total_mods={notes_total} != len(mods)={len(mods)}"

    sidecar_entry = None
    for m in mods:
        assert m.get("filename"), f"Missing filename: {m}"
        assert m.get("sha1") or m.get("sha512"), f"Missing hash: {m}"
        if m.get("source") != "local":
            assert str(m.get("download_url", "")).startswith("https://"), f"Bad URL: {m}"
        if m.get("slug") == "starfall-structurize-bridge":
            sidecar_entry = m

    dist_jar = PACK_ROOT / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    assert os.path.isfile(win_long_path(dist_jar)), f"Missing sidecar dist jar: {dist_jar}"
    dist_sha1 = _sha1_file(dist_jar)
    assert sidecar_entry is not None, "Missing starfall-structurize-bridge in mod_list.json"
    assert str(sidecar_entry.get("sha1", "")).lower() == dist_sha1, (
        f"mod_list.json sidecar sha1={sidecar_entry.get('sha1')} != dist sha1={dist_sha1}"
    )

    extras_p = PACK_ROOT / "01_blueprint" / "extras_list.json"
    if os.path.isfile(win_long_path(extras_p)):
        for ex in read_json_utf8(extras_p).get("extras", []):
            assert ex.get("target") and str(ex.get("url", "")).startswith("https://"), f"Bad extra: {ex}"

    # 6. Verify 03_instance/{server,client}/mods sidecar jar SHA-1 parity & SYMBOL_MAP.md freshness
    for side in ("server", "client"):
        inst_jar = PACK_ROOT / "03_instance" / side / "mods" / dist_jar.name
        assert os.path.isfile(win_long_path(inst_jar)), f"Missing {side} sidecar jar: {inst_jar}"
        inst_sha1 = _sha1_file(inst_jar)
        assert inst_sha1 == dist_sha1, f"{side} sidecar jar sha1={inst_sha1} != dist={dist_sha1}"

    sym_path = PACK_ROOT / "SYMBOL_MAP.md"
    assert os.path.isfile(win_long_path(sym_path)), f"Missing {sym_path}"
    sym_actual = read_utf8(sym_path)
    assert sym_actual.strip(), f"Empty {sym_path}"
    assert sym_actual == build_symbol_map_markdown(PACK_ROOT), f"Stale {sym_path}"
    _check_clean_checkout_and_fingerprint_guards(sym_actual)

    # 7. Coverage gate: every starfall_sys_*.js module must be exercised by the Full E2E (Area K)
    import importlib.util as _ilu
    _cov_path = PACK_ROOT / "tests_e2e" / "coverage_gate.py"
    _spec = _ilu.spec_from_file_location("starfall_coverage_gate", str(_cov_path))
    assert _spec is not None and _spec.loader is not None, f"Missing {_cov_path}"
    _cov_mod = _ilu.module_from_spec(_spec)
    _spec.loader.exec_module(_cov_mod)
    cov_res = _cov_mod.run_gate()
    if not cov_res["ok"]:
        raise RuntimeError(f"Coverage gate failed: {cov_res['errors']}")

    # 8. Static Mod light-thread deadlock scan (getLightEmission + getCapability/getChunk)
    light_scan = _check_mod_light_thread_deadlocks()

    # 9. E2E harness Python AST + assembled probe JS syntax gate
    e2e_safety_p = PACK_ROOT / "tests_e2e" / "safety.py"
    if os.path.isfile(win_long_path(e2e_safety_p)):
        e2e_dir_str = str(PACK_ROOT / "tests_e2e")
        if e2e_dir_str not in sys.path:
            sys.path.insert(0, e2e_dir_str)
        import safety as _e2e_safety  # type: ignore[import-not-found]
        sg_res = _e2e_safety.run_static_gate()
        if not sg_res.get("ok"):
            raise RuntimeError(f"tests_e2e static gate failed: {sg_res.get('errors')}")

    print(
        f"[OK] ci_check passed: ast_checked={len(py_targets)}, mods={len(mods)}, "
        f"sidecar_sha1={dist_sha1[:12]}, server_lint={build_res['server_lint']}, "
        f"client_lint={build_res['client_lint']}, bp_gates={build_res.get('bp_gates')}, "
        f"soft_locks={len(econ_res.get('soft_locks', []))}, "
        f"coverage={cov_res['modules']} modules/{cov_res['domain_checks']} checks, "
        f"light_deadlock_scan={light_scan}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
