# Rohit Clinic Digital — Master SEO + Master ACO integration patch

This patch replaces only `master-aco-agent/main.py` and its README. It does **not** contain or overwrite the existing Master SEO agent. Keep all existing project folders and reports.

## What the orchestrator does
1. Locates the existing Master SEO entrypoint in one of the documented candidate paths.
2. Executes it as a subprocess.
3. Requires a successful exit code and a non-empty SEO report refreshed during this run.
4. Checks the live page's title, description, canonical, headings, links, JSON-LD and visible FAQ.
5. Checks deployed `robots.txt` and `sitemap.xml`.
6. Writes `master-aco-agent/master-aco-report.txt` and exits non-zero unless both stages pass.

## Apply safely in Termux
From the project root `~/rohit-clinic-digital`, extract this patch into the project and allow overwrite of **only** `master-aco-agent/main.py` and `master-aco-agent/README.md`. Do not delete or replace `master-seo-agent`, `seo-audit-agent`, or existing reports.

Install dependencies if not already installed:

```bash
python -m pip install requests beautifulsoup4
```

Run the combined verification:

```bash
python -m py_compile master-aco-agent/main.py && python master-aco-agent/main.py
```

A true joint PASS requires exit code 0 and a freshly generated `master-aco-agent/master-aco-report.txt` showing both SEO and ACO PASS. If it reports that the SEO entrypoint is missing, preserve the files and share the exact folder/file listing; do not rename files by guesswork.
