# SEO Audit Agent

The SEO Audit sub-agent fetches the deployed Rohit Clinic Digital page, `robots.txt`, and `sitemap.xml`, checks title/meta description/canonical/headings/images/links, and writes `seo-audit-report.txt`.

The report ends with `AUDIT STATUS: PASS` or `AUDIT STATUS: FAIL`; the exit code follows the same verdict. Length observations (title and meta description length) are listed under `REVIEW:` and do not fail the audit, while missing metadata, a wrong canonical host, more than one H1, missing alt text, a `robots.txt` that blocks crawling, a missing sitemap reference and an empty sitemap do.

Run from repository root:

```bash
python -m pip install -r seo-audit-agent/requirements.txt
python seo-audit-agent/main.py
```

This is diagnostic only and does not modify the live website.
