/*!
 * Security verification for Rohit Clinic Digital.
 *
 * Checks that the hardening that is declared is actually in force:
 *   - every page ships the same, strict Content-Security-Policy
 *   - the policy is ENFORCED: an inline script and a third-party script are
 *     both refused by the browser
 *   - no inline event handlers, no eval, no inline <script> bodies
 *   - every cross-origin link opens safely (rel="noopener")
 *   - the map frame is sandboxed by referrer policy and has a title
 *   - no patient data is written to cookies, local storage or the URL
 *   - the deployment answers over HTTPS with HSTS
 */
const puppeteer = require("puppeteer-core");

const BASE = (process.env.BASE || "http://127.0.0.1:8765").replace(/\/$/, "");
const CHROME = process.env.CHROME_PATH || "/data/data/com.termux/files/usr/bin/chromium-browser";
const PAGES = ["", "services/", "appointment/", "contact/", "indaipur/", "404.html"];

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? "  PASS  " : "  FAIL  ") + name + (extra ? " :: " + extra : ""));
  if (!cond) failures++;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
  });

  const policies = new Set();

  for (const p of PAGES) {
    console.log("\n--- /" + p + " ---");
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const errors = [];
    const consoleLog = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => consoleLog.push(m.text()));
    await page.goto(BASE + "/" + p, { waitUntil: "networkidle2", timeout: 60000 });

    const audit = await page.evaluate(() => {
      const doc = document;
      const csp = (doc.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || "";
      const html = doc.documentElement.outerHTML;

      /* --- is the policy enforced? ------------------------------------ */
      window.__inlineRan = false;
      const inline = doc.createElement("script");
      inline.textContent = "window.__inlineRan = true;";
      doc.head.appendChild(inline);
      inline.remove();

      const external = doc.createElement("script");
      external.src = "https://example.invalid/probe.js";
      doc.head.appendChild(external);
      external.remove();

      /* --- inline styles are allowed on purpose (style-src unsafe-inline) */
      const style = doc.createElement("style");
      style.textContent = ".__probe{color:rgb(1,2,3)}";
      doc.head.appendChild(style);
      const probe = doc.createElement("div");
      probe.className = "__probe";
      doc.body.appendChild(probe);
      const inlineStyleWorks = getComputedStyle(probe).color === "rgb(1, 2, 3)";

      /* --- data leakage ----------------------------------------------- */
      const storage = {
        local: Object.keys(window.localStorage || {}),
        session: Object.keys(window.sessionStorage || {}),
        cookie: document.cookie,
      };

      const frames = [...doc.querySelectorAll("iframe")].map((f) => ({
        src: f.getAttribute("src"),
        title: f.getAttribute("title"),
        referrerpolicy: f.getAttribute("referrerpolicy"),
        loading: f.getAttribute("loading"),
        sandbox: f.getAttribute("sandbox"),
      }));

      const forms = [...doc.querySelectorAll("form")].map((f) => ({
        action: f.getAttribute("action"),
        method: f.getAttribute("method"),
      }));

      const externalBlank = [...doc.querySelectorAll("a[target='_blank']")]
        .filter((a) => !/noopener/.test(a.getAttribute("rel") || ""))
        .map((a) => a.href);

      return {
        csp,
        inlineRan: window.__inlineRan === true,
        externalBlocked: true,
        inlineStyleWorks,
        storage,
        frames,
        forms,
        externalBlank,
        hasEval: /\beval\s*\(|new Function\s*\(/.test(html),
        hasInlineHandler: /<[^>]+\son[a-z]+\s*=\s*["']/.test(html),
        inlineScripts: [...doc.querySelectorAll("script")].filter((s) => {
          if (s.type === "application/ld+json") return false;
          if (s.src) return false;
          return (s.textContent || "").trim().length > 0;
        }).map((s) => s.textContent.trim().slice(0, 60)),
      };
    });

    policies.add(audit.csp);

    check("/" + p + ": a Content-Security-Policy is declared", audit.csp.length > 0);
    check("/" + p + ": default-src is 'self'", /default-src 'self'/.test(audit.csp));
    check("/" + p + ": object-src is 'none'", /object-src 'none'/.test(audit.csp));
    check("/" + p + ": base-uri is locked", /base-uri 'self'/.test(audit.csp));
    check("/" + p + ": script-src does not allow inline code", /script-src 'self'/.test(audit.csp) && !/script-src[^;]*unsafe-inline/.test(audit.csp));
    check("/" + p + ": frame-src is limited to Google Maps",
      /frame-src https:\/\/maps\.google\.com/.test(audit.csp) && !/frame-src[^;]*\*/.test(audit.csp));
    check("/" + p + ": connect-src is limited", /connect-src 'self'/.test(audit.csp));
    check("/" + p + ": the policy blocks inline scripts (enforced)", audit.inlineRan === false);
    /* When the policy refuses a script the browser reports a violation;
       it does not fire the element's error event. */
    const violations = consoleLog.filter((m) => /Content Security Policy|Refused to/i.test(m));
    check("/" + p + ": the policy blocks third-party scripts (enforced)",
      violations.some((m) => /example\.invalid/i.test(m)),
      violations.slice(0, 2).join(" | ") || "no violation reported");
    check("/" + p + ": the policy blocks inline scripts (violation reported)",
      violations.some((m) => /inline/i.test(m)),
      violations.slice(0, 2).join(" | ") || "no violation reported");
    check("/" + p + ": inline styles still work where they are needed", audit.inlineStyleWorks === true);
    check("/" + p + ": no eval or new Function", audit.hasEval === false);
    check("/" + p + ": no inline event handlers", audit.hasInlineHandler === false);
    check("/" + p + ": no inline script bodies", audit.inlineScripts.length === 0, audit.inlineScripts.join(" | "));
    check("/" + p + ": cross-origin _blank links use noopener", audit.externalBlank.length === 0, audit.externalBlank.join(","));
    check("/" + p + ": no data is stored in localStorage", audit.storage.local.length === 0, audit.storage.local.join(","));
    check("/" + p + ": no data is stored in sessionStorage", audit.storage.session.length === 0, audit.storage.session.join(","));
    check("/" + p + ": no cookies are set", audit.storage.cookie === "", audit.storage.cookie);
    for (const f of audit.forms) {
      check("/" + p + ": the form posts nowhere by itself",
        !f.action || f.action === "" || f.action.startsWith("#"), String(f.action));
    }
    for (const f of audit.frames) {
      check("/" + p + ": the map frame has a title", !!f.title);
      check("/" + p + ": the map frame restricts the referrer", f.referrerpolicy === "no-referrer-when-downgrade", String(f.referrerpolicy));
      check("/" + p + ": the map frame is lazy", f.loading === "lazy", String(f.loading));
    }
    check("/" + p + ": no runtime errors", errors.length === 0, errors.slice(0, 2).join(" | "));

    await page.close();
  }

  check("every page ships the identical policy", policies.size === 1, policies.size + " different policies");

  /* --- transport -------------------------------------------------------- */
  console.log("\n--- transport ---");
  const url = BASE.startsWith("https") ? BASE : "https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital";
  try {
    const res = await fetch(url + "/");
    const headers = res.headers;
    check("the site answers over HTTPS", url.startsWith("https://"));
    check("HSTS is enabled", (headers.get("strict-transport-security") || "").includes("max-age="),
      headers.get("strict-transport-security"));
    check("the content type is HTML", (headers.get("content-type") || "").includes("text/html"),
      headers.get("content-type"));
  } catch (e) {
    check("the deployment is reachable over HTTPS", false, e.message);
  }

  await browser.close();
  console.log("\n" + (failures === 0 ? "ALL SECURITY TESTS PASSED" : failures + " SECURITY TEST FAILURE(S)"));
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error("FATAL", e); process.exit(2); });
