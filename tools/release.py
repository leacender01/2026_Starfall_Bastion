r"""One-command release for 2026_Starfall_Bastion.

  python tools/release.py --tag v0.74.0 --dry-run      # run every gate, print what would be pushed
  python tools/release.py --tag v0.74.0                # gates -> Full E2E -> tag -> push -> watch CI -> verify assets

Steps (stops at the first failure, never touches D:\server):
  1. preconditions: on `main`, clean working tree, charter version == tag, tag not yet used
  2. static gates: build_pack.py, ci_check.py (incl. coverage gate), run_e2e.py --mode static
  3. Full E2E (124+ cases + RTX 4090 Visual QA): FAIL_REGRESSION == 0, FAIL_HARNESS == 0, VQA ok
  4. archive VQA screenshots to %LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\<tag>
  5. annotated tag + explicit `git push origin main` and `git push origin <tag>`
     (a lightweight tag is NOT pushed by --follow-tags; that silently skipped the v0.73.0 release build)
  6. wait for the release-pack.yml run of that tag and verify all 6 release assets exist
"""
from __future__ import annotations

import argparse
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


def fast_domain_gate(*, colab_verified: bool = False) -> None:
    if colab_verified:
        print("[OK] fast domain gate (Colab verified mode)")
        return
    run([PY, str(E2E_DIR / "run_e2e.py"), "--mode", "fast", "--probes", "all_domains"])
    print("[OK] fast domain gate (all 6 modules)")


def full_e2e(*, colab_verified: bool = False) -> None:
    # The verdict must come from a report written by THIS run unless --colab-verified ingests official Colab artifacts.
    started = time.time()
    proc = None
    if not colab_verified:
        proc = run([PY, str(E2E_DIR / "run_e2e.py"), "--mode", "full", "--force-vqa"], check=False)
    rep_path = E2E_DIR / "artifacts" / "e2e_report.json"
    vqa_path = E2E_DIR / "artifacts" / "visual_qa_report.json"
    for pth in (rep_path, vqa_path):
        if not pth.exists() or (not colab_verified and pth.stat().st_mtime < started):
            rc = proc.returncode if proc is not None else -1
            raise SystemExit(
                f"[FAIL] Full E2E did not produce a fresh {pth.name} (exit code {rc}); "
                "nothing was tagged or pushed. Check the log above (e.g. close any running Minecraft client)."
            )
    rep = json.loads(rep_path.read_text(encoding="utf-8"))
    counts = rep["summary"]["counts"]
    vqa = json.loads(vqa_path.read_text(encoding="utf-8"))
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
    print(f"[OK] Full E2E: {counts} VQA {vqa.get('captured_shots')}/{vqa.get('total_expected_shots')}")


def hot_update_e2e(*, colab_verified: bool = False) -> None:
    """In-game hot update success + rollback on an isolated server (tests_e2e/scenario_hot_update.py)."""
    started = time.time()
    proc = None
    if not colab_verified:
        proc = run([PY, str(E2E_DIR / "scenario_hot_update.py")], check=False)
    rep_path = E2E_DIR / "artifacts" / "hot_update_report.json"
    if not rep_path.exists() or (not colab_verified and rep_path.stat().st_mtime < started):
        rc = proc.returncode if proc is not None else -1
        raise SystemExit(f"[FAIL] hot-update E2E produced no fresh report (exit code {rc})")
    rep = json.loads(rep_path.read_text(encoding="utf-8"))
    if not rep.get("ok"):
        bad = [c["id"] for c in rep.get("checks", []) if not c.get("ok")]
        raise SystemExit(f"[FAIL] hot-update E2E failed: {bad}")
    print(f"[OK] hot-update E2E: {len(rep['checks'])} checks")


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
    ap.add_argument("--colab-verified", action="store_true", help="ingest Colab-produced e2e/vqa/hot_update reports without spawning local JVMs")
    args = ap.parse_args(argv)
    if not args.tag.startswith("v"):
        raise SystemExit("[FAIL] tag must look like v1.0.0")

    preconditions(args.tag, dry_run=args.dry_run)
    static_gates(colab_verified=args.colab_verified)
    fast_domain_gate(colab_verified=args.colab_verified)
    if args.dry_run:
        print(f"[DRY-RUN] would now run Full E2E, archive VQA, tag {args.tag}, push and verify the GitHub release")
        return 0
    full_e2e(colab_verified=args.colab_verified)
    hot_update_e2e(colab_verified=args.colab_verified)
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
