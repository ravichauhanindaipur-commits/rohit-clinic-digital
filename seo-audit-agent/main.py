#!/usr/bin/env python3
"""SEO Audit Agent for Rohit Clinic Digital.

Fetches the deployed page, robots.txt and sitemap.xml, audits the on-page
elements (title, meta description, canonical, headings, images, links), writes
a readable report and exits non-zero when something is wrong.

It is a read-only diagnostic: it never modifies the website.
"""
from datetime import datetime
from pathlib import Path
from urllib.parse import urljoin, urlparse
import re
import sys

import requests
from bs4 import BeautifulSoup
import xml.etree.ElementTree as ET

SITE_URL = "https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/"
OUT = Path(__file__).resolve().parent / "seo-audit-report.txt"
HEADERS = {"User-Agent": "RohitClinicDigitalSEOAudit/1.0 (+public SEO diagnostics)"}
TIMEOUT = 20

ALLOW_ALL = re.compile(r"(?im)^Allow:\s*/\s*$")


def get(url):
    return requests.get(url, headers=HEADERS, timeout=TIMEOUT, allow_redirects=True)


def clean_text(node):
    return " ".join(node.get_text(" ", strip=True).split()) if node else ""


def audit_page(response, lines, errors, notes):
    """On-page audit of the deployed homepage."""
    soup = BeautifulSoup(response.text, "html.parser")
    title = clean_text(soup.title)
    desc_tag = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
    description = (desc_tag.get("content") or "").strip() if desc_tag else ""
    canonical_tag = soup.find("link", rel=lambda value: value and "canonical" in value)
    canonical = (canonical_tag.get("href") or "").strip() if canonical_tag else ""
    robots_tag = soup.find("meta", attrs={"name": re.compile(r"^robots$", re.I)})
    robots = (robots_tag.get("content") or "").strip() if robots_tag else "(not specified)"
    h1s = soup.find_all("h1")
    h2_count = len(soup.find_all("h2"))
    images = soup.find_all("img")
    missing_alt = [img.get("src", "(no src)") for img in images if not (img.get("alt") or "").strip()]

    host = urlparse(response.url).netloc.lower()
    internal, external = set(), set()
    for anchor in soup.find_all("a", href=True):
        href = (anchor.get("href") or "").strip()
        if not href or href.startswith(("mailto:", "tel:", "javascript:")):
            continue
        parsed = urlparse(urljoin(response.url, href))
        if parsed.scheme not in ("http", "https"):
            continue
        (internal if parsed.netloc.lower() == host else external).add(parsed.geturl())

    text = clean_text(soup)

    lines.extend([
        f"Final URL: {response.url}",
        f"Title ({len(title)} characters): {title or 'MISSING'}",
        f"Meta description ({len(description)} characters): {description or 'MISSING'}",
        f"Canonical URL: {canonical or 'MISSING'}",
        f"Meta robots: {robots}",
        f"H1 count: {len(h1s)}",
        f"H2 count: {h2_count}",
        f"Images: {len(images)}; missing alt text: {len(missing_alt)}",
        f"Links: {len(internal)} internal, {len(external)} external",
        f"Visible text estimate: {len(text)} characters",
    ])

    if not title:
        errors.append("Page title is missing")
    elif not 25 <= len(title) <= 65:
        notes.append(f"Title is {len(title)} characters; 30-60 is the practical range")
    if not description:
        errors.append("Meta description is missing")
    elif not 120 <= len(description) <= 160:
        notes.append(f"Meta description is {len(description)} characters; aim for 120-160")
    if not canonical:
        errors.append("Canonical URL is missing")
    elif urlparse(canonical).netloc.lower() != host:
        errors.append("Canonical URL points at another host")
    if len(h1s) != 1:
        errors.append(f"There are {len(h1s)} H1 headings; exactly one is expected")
    if missing_alt:
        errors.append(f"{len(missing_alt)} image(s) have no alt text")
    if not internal:
        errors.append("No internal links were found on the page")
    if len(text) < 300:
        errors.append("Very little visible text was found on the page")

    return title, description, canonical, missing_alt, len(internal), len(external)


def audit_robots(response, lines, errors):
    """robots.txt has to allow crawling and point at the sitemap."""
    allow = bool(ALLOW_ALL.search(response.text))
    has_sitemap = "sitemap.xml" in response.text.lower()
    lines.append(f"robots.txt Allow /: {'YES' if allow else 'NO/NOT DECLARED'}")
    lines.append(f"robots.txt sitemap reference: {'YES' if has_sitemap else 'NO'}")
    if not allow:
        errors.append("robots.txt does not allow crawling of the root path")
    if not has_sitemap:
        errors.append("robots.txt does not reference the sitemap")


def audit_sitemap(response, lines, errors):
    """The sitemap has to be valid XML with at least one URL."""
    try:
        root = ET.fromstring(response.content)
    except ET.ParseError as exc:
        errors.append(f"Sitemap XML parse error: {exc}")
        lines.append("URL entries found: 0")
        return
    locs = [el.text.strip() for el in root.iter()
            if el.tag.rsplit("}", 1)[-1] == "loc" and (el.text or "").strip()]
    lines.append(f"URL entries found: {len(locs)}")
    for loc in locs[:10]:
        lines.append(f"  {loc}")
    if not locs:
        errors.append("Sitemap has no URL entries")


def recommendations(lines):
    lines.extend([
        "",
        "RECOMMENDED ACTIONS",
        "- Keep the title and meta description unique and factual.",
        "- Keep one H1 per page and the heading order sequential.",
        "- Describe every informative image with alt text.",
        "- Keep robots.txt allowing crawling and pointing at the sitemap.",
        "- Keep clinic claims factual; do not add unsupported medical "
        "qualifications or promises.",
    ])


def main():
    lines = [
        "ROHIT CLINIC DIGITAL — SEO AUDIT REPORT",
        f"Generated: {datetime.now().astimezone().isoformat(timespec='seconds')}",
        f"Target: {SITE_URL}",
        "Diagnostic only; no live website files are modified.",
        "",
    ]
    errors = []
    notes = []
    page = robots = sitemap = None

    for label, url in (
        ("Page", SITE_URL),
        ("robots.txt", urljoin(SITE_URL, "robots.txt")),
        ("sitemap.xml", urljoin(SITE_URL, "sitemap.xml")),
    ):
        try:
            response = get(url)
            lines.append(f"{label} HTTP status: {response.status_code}")
            if label == "Page":
                page = response
            elif label == "robots.txt":
                robots = response
            else:
                sitemap = response
            if response.status_code != 200:
                errors.append(f"{label} returned HTTP {response.status_code}")
        except requests.RequestException as exc:
            lines.append(f"{label} HTTP status: REQUEST-ERROR")
            errors.append(f"{label} request failed: {type(exc).__name__}: {exc}")

    if page is not None and page.status_code == 200:
        audit_page(page, lines, errors, notes)
    if robots is not None and robots.status_code == 200:
        audit_robots(robots, lines, errors)
    if sitemap is not None and sitemap.status_code == 200:
        audit_sitemap(sitemap, lines, errors)

    recommendations(lines)
    if notes:
        lines.extend(["", "REVIEW:"])
        lines.extend("- " + note for note in notes)
    lines.extend(["", "AUDIT STATUS: " + ("PASS" if not errors else "FAIL")])
    if errors:
        lines.append("ISSUES:")
        lines.extend("- " + error for error in errors)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines))
    print(f"Report saved to: {OUT}")
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
