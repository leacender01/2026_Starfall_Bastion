r"""One-command release for 2026_Starfall_Bastion.

  python tools/release.py --tag v0.74.0 --dry-run      # run every gate, print what would be pushed
  python tools/release.py --tag v0.74.0                # gates -> E2E (or verified cache hit) -> tag -> push -> watch CI -> verify assets
  python tools/release.py --tag v0.74.0 --force-e2e    # bypass build_fingerprint cache and force fresh E2E runs
  python tools/release.py --tag v0.74.0 --colab-verified  # ingest already-verified E2E/VQA/hot-update reports without spawning local JVMs

Steps (stops at the first failure, never touches D:\server):
  1. preconditions: on `main`, clean working tree, charter version == tag, tag not yet used
  2. static gates: build_pack.py, ci_check.py (incl. coverage gate), run_e2e.py --mode static
  3. E2E gates (skipped automatically when verified_build_fingerprint.json matches current build_fingerprint and all 3 reports pass, or when --colab-verified is passed):
     - fast domain gate (all 6 modules)
     - Full E2E (FAIL_REGRESSION == 0, FAIL_HARNESS == 0, d_server_integrity ok, VQA ok)
     - Hot-update E2E (ok == True)
  4. archive VQA screenshots to %LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\<tag>
  5. annotated tag + explicit `git push origin main` and `git push origin <tag>`
     (a lightweight tag is NOT pushed by --follow-tags; that silently skipped the v0.73.0 release build)
  6. wait for the release-pack.yml run of that tag and verify all 6 release assets exist
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

PACK_DIR = Path(__file__).resolve().parent.parent
TOOLS_DIR = PACK_DIR / "tools"
E2E_DIR = PACK_DIR / "tests_e2e"
ARTIFACTS_DIR = E2E_DIR / "artifacts"
VERIFIED_FP_PATH = ARTIFACTS_DIR / "verified_build_fingerprint.json"
E2E_REPORT_PATH = ARTIFACTS_DIR / "e2e_report.json"
VQA_REPORT_PATH = ARTIFACTS_DIR / "visual_qa_report.json"
HOT_REPORT_PATH = ARTIFACTS_DIR / "hot_update_report.json"
REPO = "leacender01/2026_Starfall_Bastion"
EXPECTED_ASSETS = {
    "manifest.json",
    "overrides_client.zip",
    "overrides_server.zip",
    "starfall_structurize_bridge-1.0.0.jar",
    "Starfall_Bastion_Prism_Bootstrap.zip",
    "Starfall_Bastion_Updater.zip",
}
PY = sys.executable


def win_long_path(p: str | os.PathLike[str]) -> str:
    raw = os.path.abspath(os.fspath(p))
    if os.name != "nt" or raw.startswith("\\\\?\\"):
        return raw
    return "\\\\?\\UNC\\" + raw[2:] if raw.startswith("\\\\") else "\\\\?\\" + raw


def _sha1_file(path: Path) -> str:
    h = hashlib.sha1()
    with open(win_long_path(path), "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest().lower()


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(win_long_path(path), "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest().lower()


def _read_json(path: Path) -> dict:
    with open(win_long_path(path), "r", encoding="utf-8") as fh:
        data = json.load(fh)
    return data if isinstance(data, dict) else {}


def _write_json(path: Path, data: dict) -> None:
    os.makedirs(win_long_path(path.parent), exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(win_long_path(tmp), "w", encoding="utf-8", newline="\n") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    os.replace(win_long_path(tmp), win_long_path(path))


def compute_build_fingerprint() -> dict[str, object]:
    """Compute a deterministic fingerprint of the current built pack & sidecar."""
    meta_path = PACK_DIR / "03_instance" / "server" / "config" / "starfall_build_meta.json"
    charter_path = PACK_DIR / "00_pack_charter.json"
    dist_jar = PACK_DIR / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    srv_jar = PACK_DIR / "03_instance" / "server" / "mods" / "starfall_structurize_bridge-1.0.0.jar"
    meta = _read_json(meta_path) if os.path.isfile(win_long_path(meta_path)) else {}
    charter_sha256 = _sha256_file(charter_path) if os.path.isfile(win_long_path(charter_path)) else ""
    sidecar_jar = dist_jar if os.path.isfile(win_long_path(dist_jar)) else srv_jar
    sidecar_sha1 = _sha1_file(sidecar_jar) if os.path.isfile(win_long_path(sidecar_jar)) else ""
    components = {
        "version": str(meta.get("version") or ""),
        "server_hot_fingerprint": str(meta.get("server_hot_fingerprint") or ""),
        "server_cold_fingerprint": str(meta.get("server_cold_fingerprint") or ""),
        "client_mods_fingerprint": str(meta.get("client_mods_fingerprint") or ""),
        "charter_sha256": charter_sha256,
        "sidecar_sha1": sidecar_sha1,
    }
    digest = hashlib.sha256(json.dumps(components, sort_keys=True).encode("utf-8")).hexdigest()
    return {"build_fingerprint": digest, "components": components}


def _reports_pass_all(expected_fp: str = "") -> tuple[bool, str]:
    for pth in (E2E_REPORT_PATH, VQA_REPORT_PATH, HOT_REPORT_PATH):
        if not os.path.isfile(win_long_path(pth)):
            return False, f"missing {pth.name}"
    try:
        rep = _read_json(E2E_REPORT_PATH)
        vqa = _read_json(VQA_REPORT_PATH)
        hot = _read_json(HOT_REPORT_PATH)
    except Exception as exc:
        return False, f"unreadable report JSON: {exc}"
    if expected_fp:
        for name, obj in (("e2e_report.json", rep), ("visual_qa_report.json", vqa), ("hot_update_report.json", hot)):
            stamped = str(obj.get("build_fingerprint") or "")
            if stamped and stamped != expected_fp:
                return False, f"{name} build_fingerprint mismatch ({stamped[:12]} != {expected_fp[:12]})"
    counts = (rep.get("summary") or {}).get("counts") or {}
    if counts.get("FAIL_REGRESSION", 0):
        return False, f"FAIL_REGRESSION={counts.get('FAIL_REGRESSION')}"
    if counts.get("FAIL_HARNESS", 0):
        return False, f"FAIL_HARNESS={counts.get('FAIL_HARNESS')}"
    if not (rep.get("d_server_integrity") or {}).get("ok", True):
        return False, "d_server_integrity not ok"
    if not vqa.get("ok"):
        return False, "visual_qa_report ok!=True"
    if not hot.get("ok"):
        return False, "hot_update_report ok!=True"
    return True, "ok"


def has_valid_cached_e2e(build_fp: str) -> bool:
    if not build_fp or not os.path.isfile(win_long_path(VERIFIED_FP_PATH)):
        return False
    try:
        cached = _read_json(VERIFIED_FP_PATH)
    except Exception:
        return False
    if str(cached.get("build_fingerprint") or "") != build_fp:
        return False
    ok, _reason = _reports_pass_all(expected_fp=build_fp)
    return ok


def stamp_verified_build_fingerprint(tag: str, fp_info: dict[str, object]) -> None:
    build_fp = str(fp_info["build_fingerprint"])
    for pth in (E2E_REPORT_PATH, VQA_REPORT_PATH, HOT_REPORT_PATH):
        if os.path.isfile(win_long_path(pth)):
            obj = _read_json(pth)
            if obj.get("build_fingerprint") != build_fp:
                obj["build_fingerprint"] = build_fp
                _write_json(pth, obj)
    rep = _read_json(E2E_REPORT_PATH)
    vqa = _read_json(VQA_REPORT_PATH)
    hot = _read_json(HOT_REPORT_PATH)
    payload = {
        "build_fingerprint": build_fp,
        "components": fp_info["components"],
        "tag": tag,
        "verified_at": datetime.now(timezone.utc).isoformat(),
        "e2e_counts": ((rep.get("summary") or {}).get("counts") or {}),
        "vqa_shots": f"{vqa.get('captured_shots')}/{vqa.get('total_expected_shots')}",
        "hot_checks": len(hot.get("checks", [])),
    }
    _write_json(VERIFIED_FP_PATH, payload)
    print(f"[OK] stamped verified_build_fingerprint={build_fp[:12]} -> {VERIFIED_FP_PATH.name}")


def run(cmd: list[str], *, check: bool = True, capture: bool = False, timeout: int | None = None) -> subprocess.CompletedProcess:
    print("$ " + " ".join(cmd), flush=True)
    proc = subprocess.run(
        cmd, cwd=str(PACK_DIR), text=True, encoding="utf-8", errors="replace",
        capture_output=capture, timeout=timeout,
    )
    if check and proc.returncode != 0:
        tail = (proc.stdout or "")[-1500:] + (proc.stderr or "")[-1500:] if capture else ""
        raise SystemExit(f"[FAIL] command exited {proc.returncode}: {' '.join(cmd)}\n{tail}")
    return proc


def git(*args: str, capture: bool = True) -> str:
    return run(["git", "-C", str(PACK_DIR), *args], capture=capture).stdout.strip()


def preconditions(tag: str, *, dry_run: bool = False) -> None:
    branch = git("branch", "--show-current")
    if branch != "main":
        raise SystemExit(f"[FAIL] releases are cut from main (current branch: {branch})")
    dirty = git("status", "--porcelain")
    if dirty:
        raise SystemExit(f"[FAIL] working tree not clean:\n{dirty}")
    charter = json.loads((PACK_DIR / "00_pack_charter.json").read_text(encoding="utf-8"))
    if f"v{charter['version']}" != tag:
        raise SystemExit(f"[FAIL] 00_pack_charter.json version is {charter['version']} but tag is {tag}")
    local_exists = bool(git("tag", "-l", tag))
    remote_exists = bool(run(["git", "-C", str(PACK_DIR), "ls-remote", "--tags", "origin", tag], capture=True).stdout.strip())
    if local_exists or remote_exists:
        if dry_run:
            print(f"[WARN] dry-run: tag {tag} already exists (local={local_exists}, origin={remote_exists}); continuing gate verification")
        elif local_exists:
            raise SystemExit(f"[FAIL] tag {tag} already exists locally")
        else:
            raise SystemExit(f"[FAIL] tag {tag} already exists on origin")
    print(f"[OK] preconditions: main={'clean'}, charter={charter['version']}, tag={tag}")


def static_gates(*, colab_verified: bool = False) -> None:
    run([PY, str(TOOLS_DIR / "build_pack.py")])
    run([PY, str(TOOLS_DIR / "ci_check.py")])
    if not colab_verified:
        run([PY, str(E2E_DIR / "run_e2e.py"), "--mode", "static"])
    if git("status", "--porcelain"):
        raise SystemExit("[FAIL] gates modified tracked files (e.g. stale SYMBOL_MAP.md); commit them first")
    print("[OK] static gates")


def fast_domain_gate(*, colab_verified: bool = False, skip_cached_fp: str = "") -> None:
    if colab_verified:
        print("[OK] fast domain gate (Colab verified mode)")
        return
    if skip_cached_fp:
        print(f"[OK] fast domain gate (cached build_fingerprint={skip_cached_fp[:12]})")
        return
    run([PY, str(E2E_DIR / "run_e2e.py"), "--mode", "fast", "--probes", "all_domains"])
    print("[OK] fast domain gate (all 6 modules)")


def full_e2e(*, colab_verified: bool = False, skip_cached_fp: str = "") -> None:
    # The verdict must come from a report written by THIS run unless --colab-verified or a verified build_fingerprint cache hit applies.
    started = time.time()
    proc = None
    skip_run = bool(colab_verified or skip_cached_fp)
    if not skip_run:
        proc = run([PY, str(E2E_DIR / "run_e2e.py"), "--mode", "full", "--force-vqa"], check=False)
    for pth in (E2E_REPORT_PATH, VQA_REPORT_PATH):
        if not os.path.isfile(win_long_path(pth)) or (not skip_run and pth.stat().st_mtime < started):
            rc = proc.returncode if proc is not None else -1
            raise SystemExit(
                f"[FAIL] Full E2E did not produce a fresh {pth.name} (exit code {rc}); "
                "nothing was tagged or pushed. Check the log above (e.g. close any running Minecraft client)."
            )
    rep = _read_json(E2E_REPORT_PATH)
    counts = rep["summary"]["counts"]
    vqa = _read_json(VQA_REPORT_PATH)
    problems = []
    if counts.get("FAIL_REGRESSION", 0):
        problems.append(f"FAIL_REGRESSION={counts['FAIL_REGRESSION']}")
    if counts.get("FAIL_HARNESS", 0):
        problems.append(f"FAIL_HARNESS={counts['FAIL_HARNESS']}")
    if not vqa.get("ok"):
        problems.append("visual QA not ok")
    if not rep.get("d_server_integrity", {}).get("ok", True):
        problems.append("D:\\server integrity check failed")
    if problems:
        print("\n=== Full E2E Failure Summary ===", flush=True)
        for item in rep.get("results", []):
            st = str(item.get("status") or "")
            if st in ("FAIL_REGRESSION", "FAIL_HARNESS"):
                print(
                    f"  [{st}] {item.get('test_id')}: {item.get('description')} -> {str(item.get('detail') or '')[:360]}",
                    flush=True,
                )
        if not vqa.get("ok"):
            for shot in vqa.get("results", []):
                if not shot.get("ok", True):
                    issues = ((shot.get("vlm_audit") or {}).get("issues") or []) if isinstance(shot.get("vlm_audit"), dict) else []
                    print(
                        f"  [VQA_FAIL] {shot.get('id')} ({shot.get('file')}): issues={issues or shot.get('opencv_defect')}",
                        flush=True,
                    )
        print("Suggested re-verify commands:", flush=True)
        print("  python tests_e2e/run_e2e.py --mode fast --probes all_domains", flush=True)
        print("  python tests_e2e/run_e2e.py --mode full --only-failed", flush=True)
        raise SystemExit(f"[FAIL] Full E2E: {problems} counts={counts}")
    src_note = "colab-verified" if colab_verified else (f"cached {skip_cached_fp[:12]}" if skip_cached_fp else "fresh")
    print(f"[OK] Full E2E ({src_note}): {counts} VQA {vqa.get('captured_shots')}/{vqa.get('total_expected_shots')}")


def hot_update_e2e(*, colab_verified: bool = False, skip_cached_fp: str = "") -> None:
    """In-game hot update success + rollback on an isolated server (tests_e2e/scenario_hot_update.py)."""
    started = time.time()
    proc = None
    skip_run = bool(colab_verified or skip_cached_fp)
    if not skip_run:
        proc = run([PY, str(E2E_DIR / "scenario_hot_update.py")], check=False)
    if not os.path.isfile(win_long_path(HOT_REPORT_PATH)) or (not skip_run and HOT_REPORT_PATH.stat().st_mtime < started):
        rc = proc.returncode if proc is not None else -1
        raise SystemExit(f"[FAIL] hot-update E2E produced no fresh report (exit code {rc})")
    rep = _read_json(HOT_REPORT_PATH)
    if not rep.get("ok"):
        bad = [c["id"] for c in rep.get("checks", []) if not c.get("ok")]
        raise SystemExit(f"[FAIL] hot-update E2E failed: {bad}")
    src_note = "colab-verified" if colab_verified else (f"cached {skip_cached_fp[:12]}" if skip_cached_fp else "fresh")
    print(f"[OK] hot-update E2E ({src_note}): {len(rep['checks'])} checks")


def report_update_class(tag: str) -> None:
    """Print whether the live server can take this release hot (equal server_cold_fingerprint)."""
    tags = [t for t in git("tag", "--sort=-v:refname").split() if t.startswith("v") and t != tag]
    prev = tags[0] if tags else ""
    fps = {}
    for t in (tag, prev):
        if not t:
            continue
        out = run(["gh", "release", "download", t, "--repo", REPO, "-p", "manifest.json", "-O", "-"],
                  check=False, capture=True).stdout
        try:
            fps[t] = json.loads(out or "{}").get("server_cold_fingerprint", "")
        except ValueError:
            fps[t] = ""
    if prev and fps.get(tag) and fps.get(tag) == fps.get(prev):
        print(f"[INFO] {prev} -> {tag}: HOT update (live server applies it in-game: 30 s notice, no restart)")
    else:
        print(f"[INFO] {prev or '?'} -> {tag}: COLD update (restart; players vote with /bastion update confirm)")


def archive_vqa(tag: str) -> None:
    local = os.environ.get("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    dst = Path(local) / "TaskMonitor" / "Shared_Data" / "vqa_archive" / tag
    os.makedirs(win_long_path(dst), exist_ok=True)
    shots = sorted((E2E_DIR / "artifacts" / "screenshots").glob("*.png"))
    if not shots:
        raise SystemExit("[FAIL] no Visual QA screenshots to archive; refusing to continue")
    for s in shots:
        shutil.copy2(win_long_path(s), win_long_path(dst / s.name))
    shutil.copy2(win_long_path(E2E_DIR / "artifacts" / "visual_qa_report.json"), win_long_path(dst / "visual_qa_report.json"))
    print(f"[OK] archived {len(shots)} VQA screenshots -> {dst}")


def publish(tag: str, message: str) -> None:
    git("tag", "-a", tag, "-m", message)
    run(["git", "-C", str(PACK_DIR), "push", "origin", "main"])
    run(["git", "-C", str(PACK_DIR), "push", "origin", tag])
    print(f"[OK] pushed main + annotated tag {tag}")


def wait_release(tag: str, timeout_sec: int = 900) -> None:
    deadline = time.monotonic() + timeout_sec
    run_id = None
    while time.monotonic() < deadline and run_id is None:
        out = run(["gh", "run", "list", "--repo", REPO, "--workflow", "release-pack.yml", "--limit", "5",
                   "--json", "databaseId,headBranch"], capture=True).stdout
        for r in json.loads(out or "[]"):
            if r.get("headBranch") == tag:
                run_id = str(r["databaseId"])
                break
        if run_id is None:
            time.sleep(5)
    if run_id is None:
        raise SystemExit(f"[FAIL] no release-pack.yml run appeared for {tag}")
    run(["gh", "run", "watch", run_id, "--repo", REPO, "--exit-status"])
    out = run(["gh", "release", "view", tag, "--repo", REPO, "--json", "assets"], capture=True).stdout
    names = {a["name"] for a in json.loads(out)["assets"]}
    missing = EXPECTED_ASSETS - names
    if missing:
        raise SystemExit(f"[FAIL] release {tag} is missing assets: {sorted(missing)}")
    print(f"[OK] GitHub release {tag}: run {run_id} succeeded, {len(names)} assets present")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--tag", required=True, help="e.g. v0.74.0 (must match 00_pack_charter.json)")
    ap.add_argument("--message", default="", help="annotated tag message")
    ap.add_argument("--dry-run", action="store_true", help="run preconditions + static gates only; no E2E, no push")
    ap.add_argument("--colab-verified", action="store_true", help="ingest already-verified E2E/VQA/hot-update reports without spawning local JVMs")
    ap.add_argument("--force-e2e", action="store_true", help="bypass verified_build_fingerprint.json cache and force fresh E2E runs")
    args = ap.parse_args(argv)
    if not args.tag.startswith("v"):
        raise SystemExit("[FAIL] tag must look like v1.0.0")
    if args.colab_verified and args.force_e2e:
        raise SystemExit("[FAIL] --colab-verified and --force-e2e cannot be used together")

    preconditions(args.tag, dry_run=args.dry_run)
    static_gates(colab_verified=args.colab_verified)
    fp_info = compute_build_fingerprint()
    build_fp = str(fp_info["build_fingerprint"])
    skip_cached_fp = ""
    if not args.colab_verified and not args.force_e2e and has_valid_cached_e2e(build_fp):
        skip_cached_fp = build_fp
        print(f"[OK] E2E cache hit: verified_build_fingerprint={build_fp[:12]} matches current build and all 3 reports pass")

    fast_domain_gate(colab_verified=args.colab_verified, skip_cached_fp=skip_cached_fp)
    if args.dry_run:
        mode_note = "using verified E2E cache" if skip_cached_fp else ("Colab-verified" if args.colab_verified else "would run Full E2E")
        print(f"[DRY-RUN] {mode_note}, archive VQA, tag {args.tag}, push and verify the GitHub release")
        return 0
    full_e2e(colab_verified=args.colab_verified, skip_cached_fp=skip_cached_fp)
    hot_update_e2e(colab_verified=args.colab_verified, skip_cached_fp=skip_cached_fp)
    if not skip_cached_fp:
        stamp_verified_build_fingerprint(args.tag, fp_info)
    archive_vqa(args.tag)
    publish(args.tag, args.message or f"release {args.tag}")
    wait_release(args.tag)
    report_update_class(args.tag)
    gen = TOOLS_DIR / "gen_handoff.py"
    if gen.exists():
        run([PY, str(gen)], check=False)
    print(f"[DONE] {args.tag} released. D:\\server was NOT touched; deploy only on explicit request via tools/deploy_live_server.ps1")
    return 0


if __name__ == "__main__":
    sys.exit(main())
