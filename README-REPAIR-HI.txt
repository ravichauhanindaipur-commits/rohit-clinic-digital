ROHIT CLINIC DIGITAL — MASTER SEO + SEO AUDIT + MASTER ACO
सुधारा हुआ संयुक्त पैकेज

इस पैकेज में तीनों एजेंट शामिल हैं:
- master-seo-agent/master_seo_agent.py
- seo-audit-agent/main.py
- master-aco-agent/main.py

क्या सुधारा गया:
1. Master ACO अब केवल किसी पुराने/पहले मिले SEO report को देखकर PASS नहीं करेगा।
2. हर रन से पहले पुरानी Master SEO report हटाई जाती है।
3. Master SEO का exit code 0, नई Master SEO report में MASTER STATUS: SUCCESS,
   और SEO Audit report में AUDIT STATUS: PASS — तीनों जरूरी हैं।
4. Live website, robots.txt और sitemap.xml checks भी जरूरी हैं।
5. किसी भी जरूरी चरण के FAIL होने पर संयुक्त रन का exit code non-zero रहेगा।

Termux में प्रोजेक्ट root से सुरक्षित तरीके से ZIP extract करें। Existing project का backup रखें।
यह ZIP तीनों agent folders को update करने के लिए है; यदि आपके project में इन files में
आपके अपने बदलाव हैं तो पहले backup लें।

कमांड:
python -m pip install requests beautifulsoup4
python -m py_compile master-seo-agent/master_seo_agent.py seo-audit-agent/main.py master-aco-agent/main.py
python master-aco-agent/main.py

सच्चा LIVE PASS तभी माना जाएगा जब Termux पर exit code 0 हो और नई
master-aco-agent/master-aco-report.txt में तीनों lines PASS हों:
Master SEO execution + fresh report: PASS
ACO public-site checks: PASS
JOINT MASTER SEO + ACO RUN: PASS

यह diagnostic है; Google ranking, indexing, AI citation या patient calls की गारंटी नहीं।
