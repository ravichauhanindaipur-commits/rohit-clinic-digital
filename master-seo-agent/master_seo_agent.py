#!/usr/bin/env python3
"""Master runner for the Rohit Clinic Digital SEO audit.

Runs the explicitly configured SEO Audit Agent, verifies its fresh report,
and writes a combined master report. It never edits or publishes the website.
"""
from datetime import datetime
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
AGENT_DIR = ROOT / "seo-audit-agent"
AGENT_ENTRYPOINT = AGENT_DIR / "main.py"
AGENT_REPORT = AGENT_DIR / "seo-audit-report.txt"
MASTER_REPORT = Path(__file__).resolve().parent / "master-seo-report.txt"


def verify_agent_report(report_text):
    """Return verification messages and whether the live checks passed."""
    checks = []
    missing = [label for label in ("Page", "robots.txt", "sitemap.xml")
               if not re.search(rf"{re.escape(label)} HTTP status:\s*200", report_text)]
    http_ok = not missing
    checks.append(
        "HTTP checks (page, robots.txt, sitemap.xml): "
        + ("PASS" if http_ok else "FAIL")
        + ("" if http_ok else " — no HTTP 200 for " + ", ".join(missing))
    )

    sitemap_match = re.search(r"URL entries found:\s*(\d+)", report_text)
    sitemap_ok = bool(sitemap_match and int(sitemap_match.group(1)) > 0)
    checks.append(f"Sitemap contains at least one URL: {'PASS' if sitemap_ok else 'FAIL'}")

    title_ok = bool(re.search(r"Title \(\d+ characters\):\s*\S", report_text))
    description_ok = bool(re.search(r"Meta description \(\d+ characters\):\s*\S", report_text))
    checks.append(f"Title present: {'PASS' if title_ok else 'FAIL'}")
    checks.append(f"Meta description present: {'PASS' if description_ok else 'FAIL'}")

    audit_ok = "AUDIT STATUS: PASS" in report_text
    checks.append(f"SEO audit status: {'PASS' if audit_ok else 'FAIL'}")

    return checks, all((http_ok, sitemap_ok, title_ok, description_ok, audit_ok))


def main():
    print("\n=== ROHIT CLINIC MASTER SEO AGENT ===\n")
    errors = []

    if not AGENT_DIR.is_dir():
        errors.append(f"SEO agent folder not found: {AGENT_DIR}")
    elif not AGENT_ENTRYPOINT.is_file():
        errors.append(f"Configured SEO agent entrypoint not found: {AGENT_ENTRYPOINT}")

    if errors:
        for error in errors:
            print("ERROR:", error)
        MASTER_REPORT.write_text(
            "ROHIT CLINIC DIGITAL — MASTER SEO REPORT\n"
            f"Generated: {datetime.now().astimezone().isoformat(timespec='seconds')}\n"
            "MASTER STATUS: FAILED\n" + "\n".join(errors) + "\n",
            encoding="utf-8",
        )
        return 1

    # Remove the old reports so a failed run cannot leave a stale PASS behind:
    # the sub-agent report is written by this run, and the master report is
    # rewritten below with the outcome of this run.
    try:
        AGENT_REPORT.unlink(missing_ok=True)
        MASTER_REPORT.unlink(missing_ok=True)
    except OSError as exc:
        print("ERROR: Could not clear old reports:", exc)
        return 1

    print(f"--- Running configured sub-agent: {AGENT_ENTRYPOINT.name} ---")
    try:
        result = subprocess.run(
            [sys.executable, str(AGENT_ENTRYPOINT)],
            cwd=str(AGENT_DIR),
            check=False,
        )
    except OSError as exc:
        errors.append(f"Could not start SEO Audit Agent: {exc}")
        result_code = None
    else:
        result_code = result.returncode
        print("Sub-agent exit code:", result_code)
        if result_code != 0:
            errors.append(f"SEO Audit Agent exited with code {result_code}")

    report_text = ""
    if AGENT_REPORT.is_file():
        report_text = AGENT_REPORT.read_text(encoding="utf-8")
    else:
        errors.append(f"Fresh sub-agent report was not created: {AGENT_REPORT}")

    checks = []
    report_ok = False
    if report_text:
        checks, report_ok = verify_agent_report(report_text)
        if not report_ok:
            errors.append("One or more report verification checks failed.")

    master_ok = result_code == 0 and bool(report_text) and report_ok and not errors
    master_lines = [
        "ROHIT CLINIC DIGITAL — MASTER SEO REPORT",
        f"Generated: {datetime.now().astimezone().isoformat(timespec='seconds')}",
        "Configured sub-agents: 1 (seo-audit-agent/main.py)",
        f"Sub-agent exit code: {result_code}",
        "",
        "VERIFICATION CHECKS:",
        *(checks or ["Report verification: NOT RUN"]),
        "",
        f"MASTER STATUS: {'SUCCESS' if master_ok else 'FAILED'}",
        "",
        "SUB-AGENT REPORT:",
        report_text.rstrip() if report_text else "(No fresh sub-agent report available.)",
    ]
    if errors:
        master_lines.extend(["", "ERRORS:", *[f"- {error}" for error in errors]])

    MASTER_REPORT.parent.mkdir(parents=True, exist_ok=True)
    MASTER_REPORT.write_text("\n".join(master_lines) + "\n", encoding="utf-8")
    print("\n".join(master_lines[:12]))
    print(f"\nMaster report saved to: {MASTER_REPORT}")
    print(f"MASTER STATUS: {'SUCCESS' if master_ok else 'FAILED'}")
    return 0 if master_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
