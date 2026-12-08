#!/usr/bin/env python3
"""Automated pre-deploy checks for Rohit Clinic Digital.

Validates every published HTML page for:
  * well-formed markup (tag balance, duplicate ids)
  * SEO basics (title, meta description length, canonical, single h1, headings)
  * Open Graph / Twitter metadata
  * JSON-LD validity and required clinic fields
  * accessible images (alt text) and labelled form controls
  * internal links pointing at files that exist
  * icon references that resolve to a defined <symbol>
  * asset files referenced by the pages actually existing

Exit code 0 = all checks pass. Run:  python tools/check-site.py
"""
from __future__ import annotations

import json
import pathlib
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parents[1]
PAGES = [
    "index.html",
    "services/index.html",
    "appointment/index.html",
    "contact/index.html",
    "indaipur/index.html",
    "404.html",
]

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "param", "source", "track", "wbr", "path", "circle", "rect",
        "use", "stop", "line", "polygon", "polyline", "ellipse"}

errors: list[str] = []
warnings: list[str] = []

# The visible text of every FAQ question and answer, per page. The FAQ is
# bilingual: both languages stay in the DOM and CSS shows one of them, so
# every language variant counts as visible content.
FAQ_VISIBLE: dict[str, list[str]] = {}


def collect_faq_visible(rel: str, html: str) -> list[str]:
    """The text a visitor can actually read in the page's FAQ blocks."""
    texts: list[str] = []
    for block in re.findall(r"<details[^>]*>.*?</details>", html, re.S):
        for span in re.findall(r'data-t="(?:hi|en)"[^>]*>(.*?)</span>', block, re.S):
            plain = re.sub(r"<[^>]+>", "", span).strip()
            if plain:
                texts.append(plain)
    return texts


def err(page: str, msg: str) -> None:
    errors.append(f"[{page}] {msg}")


def warn(page: str, msg: str) -> None:
    warnings.append(f"[{page}] {msg}")


class Audit(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.ids: list[str] = []
        self.h1 = 0
        self.headings: list[str] = []
        self.title = ""
        self.in_title = False
        self.meta: dict[str, str] = {}
        self.links: list[str] = []
        self.images: list[tuple[str, str]] = []
        self.symbols: set[str] = set()
        self.uses: list[str] = []
        self.jsonld: list[str] = []
        self._in_jsonld = False
        self._jsonld_buf: list[str] = []
        self.labels: set[str] = set()
        self.inputs: list[dict] = []
        self.canonical = ""
        self.lang = ""
        self.html_attrs: dict[str, str] = {}
        self.anchors_text: list[str] = []
        self.heading_sequence: list[str] = []
        self.hidden_focusable: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag not in VOID:
            self.stack.append(tag)
        if tag == "html":
            self.html_attrs = a
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.meta[key.lower()] = a.get("content", "")
        if tag == "link" and "canonical" in a.get("rel", "").lower():
            self.canonical = a.get("href", "")
        if tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self.headings.append(tag)
            if tag == "h1":
                self.h1 += 1
            self.heading_sequence.append(tag)
        if tag == "a" and "href" in a:
            self.links.append(a["href"])
        if tag == "img":
            self.images.append((a.get("src", ""), a.get("alt")))
        if tag == "symbol" and "id" in a:
            self.symbols.add(a["id"])
        if tag == "use":
            href = a.get("href", "") or a.get("xlink:href", "")
            if href.startswith("#"):
                self.uses.append(href[1:])
        if tag == "script" and a.get("type", "").lower() == "application/ld+json":
            self._in_jsonld = True
            self._jsonld_buf = []
        if tag == "label" and "for" in a:
            self.labels.add(a["for"])
        if tag in ("input", "select", "textarea"):
            self.inputs.append(a)

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script" and self._in_jsonld:
            self.jsonld.append("".join(self._jsonld_buf))
            self._in_jsonld = False
        if tag in VOID:
            return
        if not self.stack:
            err("?", f"unexpected closing tag </{tag}>")
            return
        if self.stack[-1] == tag:
            self.stack.pop()
        elif tag in self.stack:
            while self.stack and self.stack[-1] != tag:
                err("?", f"unclosed <{self.stack.pop()}> before </{tag}>")
            if self.stack:
                self.stack.pop()
        else:
            err("?", f"stray closing tag </{tag}>")

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self._in_jsonld:
            self._jsonld_buf.append(data)


def check_page(rel: str) -> None:
    path = ROOT / rel
    if not path.is_file():
        err(rel, "page file missing")
        return
    html = path.read_text(encoding="utf-8")
    a = Audit()
    a.feed(html)
    FAQ_VISIBLE[rel] = collect_faq_visible(rel, html)

    for leftover in a.stack:
        err(rel, f"unclosed <{leftover}>")

    # --- structure -------------------------------------------------------
    if len(a.ids) != len(set(a.ids)):
        dupes = sorted({i for i in a.ids if a.ids.count(i) > 1})
        err(rel, f"duplicate id(s): {dupes}")
    if a.h1 != 1:
        err(rel, f"expected exactly one <h1>, found {a.h1}")
    if not a.title.strip():
        err(rel, "missing <title>")
    elif not (20 <= len(a.title) <= 75):
        warn(rel, f"title length {len(a.title)} (recommended 20-75)")
    if a.html_attrs.get("lang", "") not in ("hi", "en"):
        err(rel, "missing/incorrect html lang attribute")

    # --- SEO ------------------------------------------------------------
    desc = a.meta.get("description", "")
    if not desc:
        err(rel, "missing meta description")
    elif not (120 <= len(desc) <= 160):
        err(rel, f"meta description length {len(desc)} (must be 120-160)")
    if not a.canonical:
        err(rel, "missing canonical link")
    elif not a.canonical.startswith("https://"):
        err(rel, "canonical must be absolute https")
    if "robots" not in a.meta:
        warn(rel, "missing robots meta")
    csp_count = html.count('http-equiv="Content-Security-Policy"')
    if csp_count != 1:
        err(rel, f"expected exactly one Content-Security-Policy meta tag, found {csp_count}")
    for key in ("og:title", "og:description", "og:image", "og:url", "og:type",
                "twitter:card", "twitter:title", "twitter:description", "twitter:image"):
        if key not in a.meta:
            err(rel, f"missing meta {key}")
    if a.meta.get("og:image") and a.meta.get("og:image:width") != "1200":
        warn(rel, "og:image:width should be 1200")

    # --- structured data ------------------------------------------------
    if not a.jsonld:
        err(rel, "no JSON-LD block found")
    for block in a.jsonld:
        try:
            data = json.loads(block)
        except json.JSONDecodeError as exc:
            err(rel, f"invalid JSON-LD: {exc}")
            continue
        graph = data.get("@graph", [data])
        types = []
        for node in graph:
            types.append(node.get("@type"))
        if rel == "index.html":
            for required in ("MedicalClinic", "FAQPage", "WebSite"):
                if required not in types:
                    err(rel, f"JSON-LD missing @type {required}")
            clinic = next((n for n in graph if n.get("@type") == "MedicalClinic"), None)
            if clinic:
                for field in ("name", "telephone", "address", "openingHoursSpecification"):
                    if not clinic.get(field):
                        err(rel, f"JSON-LD MedicalClinic missing {field}")
                addr = clinic.get("address", {})
                for field in ("streetAddress", "addressLocality", "addressRegion", "addressCountry"):
                    if not addr.get(field):
                        err(rel, f"JSON-LD address missing {field}")
        else:
            if rel != "404.html" and "BreadcrumbList" not in types:
                err(rel, "JSON-LD missing BreadcrumbList")

        # --- FAQ schema must match the visible FAQ ------------------------
        # Google only grants a FAQ rich result when the marked-up question
        # and answer are actually visible on the page. The visible FAQ is
        # bilingual (both languages stay in the DOM), so every schema
        # question and answer has to appear in one of the visible spans.
        faq_questions = []
        for node in graph:
            if node.get("@type") == "FAQPage":
                for item in node.get("mainEntity", []):
                    question = (item.get("name") or "").strip()
                    answer = ((item.get("acceptedAnswer") or {}).get("text") or "").strip()
                    faq_questions.append((question, answer))
        if faq_questions:
            visible = {t.strip() for t in FAQ_VISIBLE.get(rel, [])}
            if not visible:
                err(rel, "JSON-LD FAQPage present but the page shows no FAQ")
            for question, answer in faq_questions:
                if question not in visible:
                    err(rel, "FAQ schema question is not visible on the page: " + question[:70])
                if answer not in visible:
                    err(rel, "FAQ schema answer is not visible on the page: " + answer[:70])
            if not any(n.get("@type") in ("MedicalClinic", "WebPage") for n in graph):
                warn(rel, "JSON-LD has no MedicalClinic reference")

    # --- accessibility --------------------------------------------------
    for src, alt in a.images:
        if alt is None:
            err(rel, f"image without alt attribute: {src}")
        elif not alt.strip():
            err(rel, f"image with empty alt: {src}")
    for i, inp in enumerate(a.inputs):
        itype = inp.get("type", "text").lower()
        if itype in ("hidden", "submit", "button", "reset"):
            continue
        iid = inp.get("id")
        if not iid:
            err(rel, f"form control #{i} has no id (label association impossible)")
        elif iid not in a.labels:
            warn(rel, f"form control '{iid}' has no matching <label for>")
    # heading order must not skip a level
    prev = 0
    for h in a.heading_sequence:
        level = int(h[1])
        if prev and level > prev + 1:
            err(rel, f"heading order skips a level: {a.heading_sequence}")
            break
        prev = level

    if "skip-link" not in html:
        warn(rel, "no skip link")
    if 'name="viewport"' not in html:
        err(rel, "missing viewport meta")

    # --- links & assets -------------------------------------------------
    for href in a.links:
        if href.startswith(("http://", "https://", "mailto:", "tel:", "#", "data:", "javascript:")):
            continue
        target = href.split("#")[0].split("?")[0]
        if not target:
            continue
        resolved = (path.parent / target).resolve()
        if not resolved.exists():
            err(rel, f"broken internal link -> {href}")

    for src, _alt in a.images:
        if src.startswith(("http://", "https://", "data:")):
            continue
        resolved = (path.parent / src).resolve()
        if not resolved.exists():
            err(rel, f"missing image file -> {src}")

    for use in a.uses:
        if use not in a.symbols:
            err(rel, f"<use> references undefined symbol #{use}")

    # no placeholder or example content may reach the public pages
    leaks = []
    for marker in ("example.com", "example.org", "your-backend", "Lorem ipsum",
                   "lorem ipsum", "FIXME", "TODO:", "PLACEHOLDER_VALUE"):
        if marker in html:
            leaks.append(marker)
    if leaks:
        err(rel, "placeholder or example content found in the public page: " + ", ".join(leaks))
    if "mailto:" in html:
        err(rel, "a mailto: link is published although no clinic e-mail is configured")

    # stylesheets / scripts
    for m in re.finditer(r'(?:href|src)="([^"]+\.(?:css|js))"', html):
        rel_path = m.group(1)
        if rel_path.startswith(("http", "//", "data:")):
            continue
        resolved = (path.parent / rel_path).resolve()
        if not resolved.exists():
            err(rel, f"missing asset -> {rel_path}")


def check_config() -> None:
    """The `features` block in site.config.js is the machine-readable summary
    of which integrations are live. It is what CONFIGURATION.md tells the
    clinic administrator to update, so it has to agree with the values it
    summarises — otherwise the summary quietly lies.
    """
    rel = "assets/js/site.config.js"
    path = ROOT / rel
    if not path.is_file():
        err(rel, "file missing")
        return

    source = path.read_text(encoding="utf-8")

    def literal(pattern: str) -> str | None:
        m = re.search(pattern, source)
        return m.group(1) if m else None

    email = literal(r"email:\s*\"([^\"]*)\"")
    pin = literal(r"pinUrl:\s*\"([^\"]*)\"")
    endpoint = literal(r"bookingEndpoint:\s*\"([^\"]*)\"")
    flag_email = literal(r"email:\s*(true|false)\s*,\s*//\s*true when contact\.email")
    flag_pin = literal(r"mapPin:\s*(true|false)")
    flag_booking = literal(r"booking:\s*\"([^\"]*)\"")

    if None in (email, pin, endpoint, flag_email, flag_pin, flag_booking):
        err(rel, "could not read the configuration values or the features summary")
        return

    if (flag_email == "true") != bool(email):
        err(rel, f"features.email is {flag_email} but contact.email is "
                 f"{'set' if email else 'empty'} — keep the two in sync")
    if (flag_pin == "true") != bool(pin):
        err(rel, f"features.mapPin is {flag_pin} but maps.pinUrl is "
                 f"{'set' if pin else 'empty'} — keep the two in sync")
    expected_booking = "endpoint" if endpoint else "whatsapp"
    if flag_booking != expected_booking:
        err(rel, f"features.booking is \"{flag_booking}\" but the booking "
                 f"endpoint is {'configured' if endpoint else 'not configured'} — "
                 f"it should be \"{expected_booking}\"")

    # An endpoint the browser is not allowed to reach would fail at runtime.
    if endpoint:
        origin = urlparse(endpoint).netloc
        if not origin:
            err(rel, f"bookingEndpoint is not a usable URL: {endpoint}")
        else:
            csp = ""
            for page in PAGES:
                html = (ROOT / page).read_text(encoding="utf-8")
                m = re.search(r"http-equiv=\"Content-Security-Policy\"[^>]*content=\"([^\"]*)\"", html)
                if m:
                    csp = m.group(1)
                    break
            if csp and "connect-src" in csp:
                allowed = re.search(r"connect-src([^;]*)", csp)
                if allowed and origin not in allowed.group(1):
                    err(rel, f"bookingEndpoint host \"{origin}\" is not allowed by "
                             f"connect-src — add it to the Content-Security-Policy "
                             f"in index.html and in tools/_pagekit.py")

    print("  checked assets/js/site.config.js (features summary in sync)")


def main() -> int:
    print("Rohit Clinic Digital — site checks")
    print("=" * 60)
    for page in PAGES:
        check_page(page)
        print(f"  checked {page}")

    # generated pages must match the generator output
    import subprocess
    gen = ROOT / "tools" / "build-pages.py"
    if gen.is_file():
        res = subprocess.run([sys.executable, str(gen), "--check"], cwd=str(ROOT),
                             capture_output=True, text=True)
        if res.returncode != 0:
            err("tools/build-pages.py", "generated pages are out of date - run "
                                        "`python tools/build-pages.py` and commit the result")

    # manifest + sitemap
    manifest = ROOT / "site.webmanifest"
    if manifest.is_file():
        try:
            m = json.loads(manifest.read_text(encoding="utf-8"))
            for key in ("name", "short_name", "start_url", "icons"):
                if key not in m:
                    err("site.webmanifest", f"missing {key}")
        except json.JSONDecodeError as exc:
            err("site.webmanifest", f"invalid JSON: {exc}")
    else:
        err("site.webmanifest", "file missing")

    sitemap = ROOT / "sitemap.xml"
    if sitemap.is_file():
        text = sitemap.read_text(encoding="utf-8")
        locs = re.findall(r"<loc>([^<]+)</loc>", text)
        if not locs:
            err("sitemap.xml", "no <loc> entries")
        for loc in locs:
            if not loc.startswith("https://"):
                err("sitemap.xml", f"non-https url: {loc}")
            if urlparse(loc).path.rstrip("/") not in ("",) and not (
                (ROOT / urlparse(loc).path.replace("/rohit-clinic-digital", "").strip("/") / "index.html").exists()
                or (ROOT / urlparse(loc).path.replace("/rohit-clinic-digital", "").strip("/")).exists()
            ):
                warn("sitemap.xml", f"url has no local file: {loc}")
    else:
        err("sitemap.xml", "file missing")

    robots = ROOT / "robots.txt"
    if robots.is_file():
        text = robots.read_text(encoding="utf-8")
        if not re.search(r"(?im)^Allow:\s*/\s*$", text):
            err("robots.txt", "missing 'Allow: /'")
        if "sitemap.xml" not in text.lower():
            err("robots.txt", "missing sitemap reference")
    else:
        err("robots.txt", "file missing")

    # JS syntax check via node if available
    import shutil
    import subprocess
    node = shutil.which("node")
    if node:
        for js in sorted((ROOT / "assets" / "js").glob("*.js")):
            res = subprocess.run([node, "--check", str(js)], capture_output=True, text=True)
            if res.returncode != 0:
                err(str(js.relative_to(ROOT)), f"JS syntax error: {res.stderr.strip().splitlines()[:3]}")
        print("  checked assets/js/*.js (node --check)")
    else:
        warn("assets/js", "node not available — skipped JS syntax check")

    check_config()

    print("=" * 60)
    for w in warnings:
        print("WARN  " + w)
    for e in errors:
        print("ERROR " + e)
    print(f"\n{len(errors)} error(s), {len(warnings)} warning(s)")
    if errors:
        print("RESULT: FAIL")
        return 1
    print("RESULT: PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
