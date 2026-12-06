#!/usr/bin/env python3
"""Rohit Clinic Digital: strict Master SEO + Master ACO orchestrator.

Runs the existing Master SEO agent first, verifies its report, then performs
public-site ACO/AI-search readiness diagnostics. Diagnostic only: no site edits.
"""
from pathlib import Path
from datetime import datetime
from urllib.parse import urljoin, urlparse
import re
import subprocess
import sys

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SITE_URL = "https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/"
SEO_SCRIPT_CANDIDATES = [
    ROOT / "master-seo-agent" / "master_seo_agent.py",
    ROOT / "master-seo-agent" / "main.py",
    ROOT / "master_seo_agent.py",
]
SEO_AUDIT_REPORT = ROOT / "seo-audit-agent" / "seo-audit-report.txt"
MASTER_SEO_REPORT = ROOT / "master-seo-agent" / "master-seo-report.txt"
HEADERS = {"User-Agent": "RohitClinicMasterSEOACO/2.0"}
TIMEOUT = 20


def fetch(url):
    response = requests.get(url, headers=HEADERS, timeout=TIMEOUT, allow_redirects=True)
    response.raise_for_status()
    return response


def run_seo_master(lines):
    """Run Master SEO and require both reports to be newly generated and PASS."""
    lines.extend(["1) MASTER SEO AGENT INTEGRATION", f"Project root: {ROOT}"])
    script = next((p for p in SEO_SCRIPT_CANDIDATES if p.is_file()), None)
    if script is None:
        lines.append("FAIL: Master SEO entrypoint not found.")
        lines.append("Checked: " + "; ".join(str(p.relative_to(ROOT)) for p in SEO_SCRIPT_CANDIDATES))
        return False

    # Remove old master output before execution so stale reports cannot pass.
    try:
        MASTER_SEO_REPORT.unlink(missing_ok=True)
    except OSError as exc:
        lines.append(f"FAIL: Could not clear previous Master SEO report: {exc}")
        return False

    lines.append(f"SEO entrypoint: {script.relative_to(ROOT)}")
    try:
        result = subprocess.run(
            [sys.executable, str(script)], cwd=str(ROOT), text=True,
            capture_output=True, timeout=180, check=False,
        )
    except Exception as exc:
        lines.append(f"FAIL: Could not execute Master SEO: {type(exc).__name__}: {exc}")
        return False

    lines.append(f"Master SEO exit code: {result.returncode}")
    if result.stdout.strip():
        lines.append("Master SEO stdout (last 15 lines):")
        lines.extend("  " + x for x in result.stdout.strip().splitlines()[-15:])
    if result.stderr.strip():
        lines.append("Master SEO stderr (last 10 lines):")
        lines.extend("  " + x for x in result.stderr.strip().splitlines()[-10:])

    if not MASTER_SEO_REPORT.is_file():
        lines.append("FAIL: Fresh master-seo-agent/master-seo-report.txt was not created.")
        return False
    master_text = MASTER_SEO_REPORT.read_text(encoding="utf-8", errors="replace")
    master_fresh = bool(master_text.strip())
    master_pass = "MASTER STATUS: SUCCESS" in master_text
    lines.append(f"Master SEO report: master-seo-agent/master-seo-report.txt ({MASTER_SEO_REPORT.stat().st_size} bytes)")
    lines.append(f"Master SEO report generated in this run: {'YES' if master_fresh else 'NO'}")
    lines.append(f"Master SEO report status: {'PASS' if master_pass else 'FAIL'}")

    if not SEO_AUDIT_REPORT.is_file():
        lines.append("FAIL: seo-audit-agent/seo-audit-report.txt was not created.")
        return False
    audit_text = SEO_AUDIT_REPORT.read_text(encoding="utf-8", errors="replace")
    audit_pass = "AUDIT STATUS: PASS" in audit_text
    lines.append(f"SEO Audit report: seo-audit-agent/seo-audit-report.txt ({SEO_AUDIT_REPORT.stat().st_size} bytes)")
    lines.append(f"SEO Audit report status: {'PASS' if audit_pass else 'FAIL'}")

    if result.returncode != 0:
        lines.append("FAIL: Master SEO returned a non-zero exit code.")
    return result.returncode == 0 and master_fresh and master_pass and audit_pass


def check_site(lines):
    lines.extend(["", "2) ACO / AI SEARCH READINESS CHECKS"])
    response = fetch(SITE_URL)
    soup = BeautifulSoup(response.text, "html.parser")
    final_url = response.url
    host = urlparse(final_url).netloc.lower()
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    desc_tag = soup.find("meta", attrs={"name": re.compile("^description$", re.I)})
    description = (desc_tag.get("content") or "").strip() if desc_tag else ""
    canonical_tag = soup.find("link", rel=lambda value: value and "canonical" in value)
    canonical = (canonical_tag.get("href") or "").strip() if canonical_tag else ""
    h1_count = len(soup.find_all("h1"))
    h2_count = len(soup.find_all("h2"))
    jsonld_count = len(soup.find_all("script", attrs={"type": "application/ld+json"}))
    faq_count = len(soup.select("details summary"))
    internal, external = set(), set()
    for anchor in soup.find_all("a", href=True):
        href = anchor["href"].strip()
        if href.startswith(("mailto:", "tel:", "javascript:")):
            continue
        absolute = urljoin(final_url, href)
        parsed = urlparse(absolute)
        if parsed.scheme not in ("http", "https"):
            continue
        (internal if parsed.netloc.lower() == host else external).add(absolute)

    lines.extend([
        f"Page HTTP status: {response.status_code}", f"Final URL: {final_url}",
        f"Title length: {len(title)}", f"Meta description length: {len(description)}",
        f"Canonical: {canonical or 'MISSING'}", f"H1 count: {h1_count}",
        f"H2 count: {h2_count}", f"Internal links: {len(internal)}",
        f"External links: {len(external)}", f"JSON-LD blocks: {jsonld_count}",
        f"Visible FAQ summary elements: {faq_count}",
    ])
    observations = []
    observations.append("PASS: Title present" if title else "ACTION: Add a title")
    observations.append("PASS: Description 120–160 chars" if 120 <= len(description) <= 160 else "REVIEW: Description length/content")
    observations.append("PASS: Canonical same host" if canonical and urlparse(canonical).netloc.lower() == host else "REVIEW: Canonical")
    observations.append("PASS: Exactly one H1" if h1_count == 1 else "REVIEW: H1 count")
    observations.append("PASS: Internal links present" if internal else "REVIEW: Internal links")
    observations.append("PASS: JSON-LD present" if jsonld_count else "REVIEW: Consider accurate JSON-LD")
    observations.append("PASS: Visible FAQ present" if faq_count else "REVIEW: FAQ not detected")
    lines.extend(["", "ACO observations:"] + observations)

    lines.extend(["", "3) ROBOTS AND SITEMAP"])
    for name in ("robots.txt", "sitemap.xml"):
        r = fetch(urljoin(SITE_URL, name))
        lines.append(f"{name} HTTP status: {r.status_code}")
        if name == "robots.txt":
            lines.append(f"Allow root: {'YES' if re.search(r'(?im)^Allow:\s*/\s*$', r.text) else 'NO/NOT DECLARED'}")
            lines.append(f"Sitemap reference: {'YES' if 'sitemap.xml' in r.text.lower() else 'NO'}")
        else:
            xml = BeautifulSoup(r.text, "xml")
            locs = xml.find_all("loc")
            lines.append(f"XML loc entries: {len(locs)}")
            if not locs:
                raise RuntimeError("sitemap.xml returned no <loc> entries")


def main():
    lines = [
        "ROHIT CLINIC DIGITAL — MASTER SEO + MASTER ACO FINAL RUN",
        f"Generated: {datetime.now().astimezone().isoformat(timespec='seconds')}",
        "Scope: execute existing Master SEO, verify fresh SEO report, then run ACO checks.",
        "Diagnostic only; no live website files are modified.", "",
    ]
    seo_ok = False
    aco_ok = False
    try:
        seo_ok = run_seo_master(lines)
        check_site(lines)
        aco_ok = True
    except Exception as exc:
        lines.extend(["", f"ACO CHECKS FAIL: {type(exc).__name__}: {exc}"])

    overall = seo_ok and aco_ok
    lines.extend(["", "4) FINAL INTEGRATION STATUS",
                  f"Master SEO execution + fresh report: {'PASS' if seo_ok else 'FAIL'}",
                  f"ACO public-site checks: {'PASS' if aco_ok else 'FAIL'}",
                  f"JOINT MASTER SEO + ACO RUN: {'PASS' if overall else 'FAIL — ACTION REQUIRED'}"])
    output = "\n".join(lines) + "\n"
    report_path = ROOT / "master-aco-agent" / "master-aco-report.txt"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(output, encoding="utf-8")
    print(output)
    print(f"Report saved to: {report_path}")
    if not overall:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
