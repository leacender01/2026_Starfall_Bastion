"""Shared test runner helpers and result classification for Tiers 1-4."""

from __future__ import annotations

import re
import time
import traceback
from typing import Any, Callable

from config import KNOWN_BASELINE_V0220


def classify_result(
    test_id: str,
    *,
    feature_ids: list[str],
    tier: str,
    area: str,
    description: str,
    passed: bool,
    detail: str = "",
    error: str = "",
    harness_error: bool = False,
) -> dict[str, Any]:
    """Classify test outcome into PASS, FAIL_BASELINE_V0220, FAIL_HARNESS, or FAIL_REGRESSION."""
    baseline = KNOWN_BASELINE_V0220.get(test_id)
    matched_baseline = False
    if passed:
        status = "PASS"
    elif harness_error:
        status = "FAIL_HARNESS"
    elif baseline is not None:
        patterns = baseline.get("expected_patterns") or []
        if patterns:
            haystack = f"{detail}\n{error}"
            matched_baseline = any(re.search(str(pat), haystack, re.IGNORECASE) for pat in patterns)
        else:
            matched_baseline = True
        status = "FAIL_BASELINE_V0220" if matched_baseline else "FAIL_REGRESSION"
    else:
        status = "FAIL_REGRESSION"

    record: dict[str, Any] = {
        "test_id": test_id,
        "tier": tier,
        "area": area,
        "feature_ids": feature_ids,
        "description": description,
        "status": status,
        "passed": bool(passed),
        "detail": detail,
        "error": error,
    }
    if matched_baseline and baseline is not None and not passed:
        record["baseline_owner"] = baseline["owner"]
        record["baseline_reason"] = baseline["reason"]
    return record


def execute_test_case(
    test_id: str,
    *,
    feature_ids: list[str],
    tier: str,
    area: str,
    description: str,
    fn: Callable[[], tuple[bool, str]],
) -> dict[str, Any]:
    """Run a single test callable and catch unexpected harness exceptions cleanly."""
    t0 = time.monotonic()
    try:
        passed, detail = fn()
        rec = classify_result(
            test_id,
            feature_ids=feature_ids,
            tier=tier,
            area=area,
            description=description,
            passed=passed,
            detail=detail,
        )
    except AssertionError as exc:
        rec = classify_result(
            test_id,
            feature_ids=feature_ids,
            tier=tier,
            area=area,
            description=description,
            passed=False,
            detail=str(exc),
            error=str(exc),
            harness_error=False,
        )
    except Exception as exc:
        rec = classify_result(
            test_id,
            feature_ids=feature_ids,
            tier=tier,
            area=area,
            description=description,
            passed=False,
            detail=f"Unhandled harness exception: {exc}",
            error=traceback.format_exc(limit=4),
            harness_error=True,
        )
    rec["duration_sec"] = round(time.monotonic() - t0, 3)
    return rec


def wait_ticks(ticks: int = 10) -> None:
    """Sleep approximately `ticks / 20` seconds (+ margin) for server tick processing."""
    time.sleep(max(0.15, (ticks / 20.0) + 0.15))


def wait_server_ticks(server: Any, ticks: int = 25, timeout_sec: float = 15.0, allow_sprint: bool = True) -> int:
    """Poll server tickCount via probe until `ticks` server ticks have elapsed (uses /tick sprint when safe)."""
    from probe_bridge import run_probe

    if not server.is_running():
        raise RuntimeError("Server exited unexpectedly during wait_server_ticks")
    st0 = run_probe(server, "state")
    t0 = int(st0["tickCount"])
    target = t0 + max(1, ticks)
    sprinted = False
    if allow_sprint and ticks >= 8 and int(st0.get("playerCount", 0)) == 0:
        try:
            server.rcon_command(f"tick sprint {ticks}")
            sprinted = True
        except Exception:
            sprinted = False
    deadline = time.monotonic() + timeout_sec
    cur = t0
    while time.monotonic() < deadline:
        if not server.is_running():
            raise RuntimeError("Server exited unexpectedly during wait_server_ticks")
        cur = int(run_probe(server, "state")["tickCount"])
        if cur >= target:
            return cur
        time.sleep(0.1 if sprinted else 0.25)
    return cur
