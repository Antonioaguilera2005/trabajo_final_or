"""Registra el número REAL de pruebas; nunca se introduce manualmente en el informe."""
import json
import time
from pathlib import Path

_start = time.perf_counter()
_counts = {"passed": 0, "failed": 0, "errors": 0}


def pytest_runtest_logreport(report):
    if report.when == "call":
        if report.passed:
            _counts["passed"] += 1
        elif report.failed:
            _counts["failed"] += 1
    elif report.failed:
        _counts["errors"] += 1


def pytest_sessionfinish(session, exitstatus):
    target = Path(__file__).resolve().parents[1] / "results/pytest_results.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text(json.dumps({**_counts, "exitstatus": int(exitstatus),
        "seconds": time.perf_counter()-_start}, indent=2), encoding="utf-8")
