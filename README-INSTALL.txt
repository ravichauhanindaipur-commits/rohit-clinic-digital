# Rohit Clinic Digital — Final Master SEO + Master ACO integration

This package combines the Master SEO entrypoint from `rohit-clinic-master-aco-update.zip` with the strict joint-run orchestrator from `Rohit_Master_SEO_ACO_Integration_Patch_v2.zip`.

Keep the existing `seo-audit-agent/` folder and its `main.py` in the repository. The Master SEO entrypoint calls `seo-audit-agent/main.py`; this package intentionally does not overwrite that existing audit sub-agent.

From the repository root, install dependencies and run:

```bash
python -m pip install requests beautifulsoup4
python -m py_compile master-seo-agent/master_seo_agent.py master-aco-agent/main.py && python master-aco-agent/main.py
```

A true joint PASS requires exit code 0 and a newly refreshed `master-aco-agent/master-aco-report.txt` with both SEO execution/fresh report and ACO public-site checks marked PASS. This is a diagnostic only; it does not guarantee Google rankings, indexing, AI citations, patient calls, or business outcomes.
