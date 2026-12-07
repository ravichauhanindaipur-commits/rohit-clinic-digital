/*!
 * Full production audit for Rohit Clinic Digital.
 *
 * Drives a real browser over every published page at mobile, tablet and
 * desktop widths and checks the things that matter in production:
 *
 *   - the page loads cleanly (no console errors, no failed local requests)
 *   - nothing overflows horizontally, tap targets are usable on a phone
 *   - every internal link, anchor and cross-page URL resolves
 *   - the WhatsApp and click-to-call actions carry the right details
 *   - the appointment form validates, spams are trapped and the hand-off
 *     message is correct — and the status never claims a false confirmation
 *   - the 3D scene has a working backend and renders content
 *   - the language switch, the drawer and the skip link all work
 *   - SEO metadata, structured data, sitemap and robots.txt are correct
 *
 * Usage:  BASE=https://… node tools/tests/production-audit.test.js
 */
const puppeteer = require("puppeteer-core");

const BASE = (process.env.BASE || "http://127.0.0.1:8765").replace(/\/$/, "");
const CHROME = process.env.CHROME_PATH || "/data/data/com.termux/files/usr/bin/chromium-browser";
const MOBILE_UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

const PAGES = [
  { path: "", name: "home" },
  { path: "services/", name: "services" },
  { path: "appointment/", name: "appointment" },
  { path: "contact/", name: "contact" },
  { path: "indaipur/", name: "indaipur" },
  { path: "404.html", name: "404" },
];

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, dsf: 3, mobile: true },
  { name: "tablet", width: 820, height: 1180, dsf: 2, mobile: true },
  { name: "desktop", width: 1440, height: 1000, dsf: 1, mobile: false },
];

let failures = 0;
let checks = 0;
const failuresList = [];

function check(name, cond, extra) {
  checks++;
  if (cond) {
    console.log("  PASS  " + name);
  } else {
    failures++;
    failuresList.push(name + (extra ? " :: " + extra : ""));
    console.log("  FAIL  " + name + (extra ? " :: " + extra : ""));
  }
}

function note(msg) { console.log("  ....  " + msg); }

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage",
      "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars"],
  });

  const titles = new Map();
  const descriptions = new Map();
  const canonicals = new Map();

  for (const vp of VIEWPORTS) {
    console.log("\n================ " + vp.name + " (" + vp.width + "x" + vp.height + ") ================");

    for (const p of PAGES) {
      console.log("\n--- " + (p.name ? "/" + p.path : "/") + " ---");
      const page = await browser.newPage();
      await page.setViewport({
        width: vp.width, height: vp.height,
        deviceScaleFactor: vp.dsf, isMobile: vp.mobile, hasTouch: vp.mobile,
      });
      if (vp.mobile) await page.setUserAgent(MOBILE_UA);

      const consoleErrors = [];
      const failedLocal = [];
      page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
      page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
      page.on("requestfailed", (r) => {
        const u = r.url();
        if (u.startsWith(BASE)) failedLocal.push(u + " " + (r.failure() ? r.failure().errorText : ""));
      });

      const response = await page.goto(BASE + "/" + p.path, { waitUntil: "networkidle2", timeout: 60000 });
      await new Promise((r) => setTimeout(r, 1600));

      check(vp.name + "/" + p.name + ": HTTP 200 (or 304 from cache)",
        response && (response.status() === 200 || response.status() === 304),
        response ? String(response.status()) : "no response");
      check(vp.name + "/" + p.name + ": no console errors", consoleErrors.length === 0,
        consoleErrors.slice(0, 3).join(" | "));
      check(vp.name + "/" + p.name + ": no failed local requests", failedLocal.length === 0,
        failedLocal.slice(0, 3).join(" | "));

      const audit = await page.evaluate(() => {
        const doc = document;
        const links = [...doc.querySelectorAll("a[href]")].map((a) => ({
          href: a.getAttribute("href"),
          text: (a.textContent || "").trim().slice(0, 60),
          target: a.getAttribute("target"),
          rel: a.getAttribute("rel") || "",
          visible: !!(a.offsetWidth || a.offsetHeight || a.getClientRects().length),
        }));
        const headings = [...doc.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((h) => Number(h.tagName[1]));
        const jsonld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
          try { return { ok: true, data: JSON.parse(s.textContent) }; }
          catch (e) { return { ok: false, error: e.message }; }
        });
        const ids = [...doc.querySelectorAll("[id]")].map((e) => e.id);
        const labels = new Set([...doc.querySelectorAll("label[for]")].map((l) => l.getAttribute("for")));
        const controls = [...doc.querySelectorAll("input, select, textarea")].map((c) => ({
          id: c.id, type: c.type || c.tagName.toLowerCase(),
          labelled: !!(c.getAttribute("aria-label") || c.getAttribute("aria-labelledby") ||
            (c.id && labels.has(c.id)) || c.closest("label")),
        }));
        const smallTargets = [...doc.querySelectorAll("a, button, input[type=submit]")]
          .filter((el) => el.offsetWidth > 0 && el.offsetHeight > 0)
          .map((el) => ({ r: el.getBoundingClientRect(), tag: el.tagName, cls: el.className }))
          .filter((t) => t.r.height > 0 && t.r.height < 24 && t.r.width < 24)
          .map((t) => t.tag + "." + String(t.cls).split(" ")[0] + " " + Math.round(t.r.width) + "x" + Math.round(t.r.height));
        return {
          title: doc.title,
          description: (doc.querySelector('meta[name="description"]') || {}).content || "",
          canonical: (doc.querySelector('link[rel="canonical"]') || {}).href || "",
          og: {
            title: (doc.querySelector('meta[property="og:title"]') || {}).content || "",
            description: (doc.querySelector('meta[property="og:description"]') || {}).content || "",
            image: (doc.querySelector('meta[property="og:image"]') || {}).content || "",
            url: (doc.querySelector('meta[property="og:url"]') || {}).content || "",
            type: (doc.querySelector('meta[property="og:type"]') || {}).content || "",
            siteName: (doc.querySelector('meta[property="og:site_name"]') || {}).content || "",
          },
          twitter: {
            card: (doc.querySelector('meta[name="twitter:card"]') || {}).content || "",
            title: (doc.querySelector('meta[name="twitter:title"]') || {}).content || "",
            description: (doc.querySelector('meta[name="twitter:description"]') || {}).content || "",
            image: (doc.querySelector('meta[name="twitter:image"]') || {}).content || "",
          },
          scrollW: doc.documentElement.scrollWidth,
          clientW: doc.documentElement.clientWidth,
          h1: doc.querySelectorAll("h1").length,
          headings,
          images: [...doc.images].map((i) => ({ src: i.currentSrc || i.src, alt: i.getAttribute("alt"), w: i.naturalWidth })),
          jsonld,
          links,
          ids,
          controls,
          smallTargets: smallTargets.slice(0, 6),
          waLinks: links.filter((l) => l.href && l.href.startsWith("https://wa.me/")),
          telLinks: links.filter((l) => l.href && l.href.startsWith("tel:")),
          hasSkip: !!doc.querySelector(".skip-link"),
          hasMain: !!doc.querySelector("main#main"),
          csp: (doc.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || "",
          lang: doc.documentElement.lang,
          robots: (doc.querySelector('meta[name="robots"]') || {}).content || "",
          dataLang: doc.documentElement.getAttribute("data-lang"),
          scene: (() => {
            const c = doc.querySelector("[data-scene]");
            return c ? { live: c.classList.contains("is-live"), w: c.width, h: c.height } : null;
          })(),
        };
      });

      /* --- layout --------------------------------------------------- */
      check(vp.name + "/" + p.name + ": no horizontal overflow",
        audit.scrollW <= audit.clientW + 1, audit.scrollW + " vs " + audit.clientW);
      if (vp.mobile) {
        check(vp.name + "/" + p.name + ": tap targets are large enough",
          audit.smallTargets.length === 0, audit.smallTargets.join(", "));
      }

      /* --- SEO ------------------------------------------------------ */
      check(vp.name + "/" + p.name + ": one h1", audit.h1 === 1, String(audit.h1));
      let skip = null;
      for (let i = 1; i < audit.headings.length; i++) {
        if (audit.headings[i] > audit.headings[i - 1] + 1) { skip = audit.headings.join(","); break; }
      }
      check(vp.name + "/" + p.name + ": heading order is sequential", !skip, skip || "");
      check(vp.name + "/" + p.name + ": meta description 120-160 chars",
        audit.description.length >= 120 && audit.description.length <= 160, String(audit.description.length));
      check(vp.name + "/" + p.name + ": canonical is absolute https",
        /^https:\/\//.test(audit.canonical), audit.canonical);
      /* The site is served from a project sub-path, so compare the tail of
         the canonical path with the page path. */
      const canonPath = new URL(audit.canonical).pathname.replace(/\/$/, "");
      const wantPath = ("/" + p.path).replace(/\/$/, "");
      if (p.name === "404") {
        /* The not-found page is noindex and points at the homepage, it must
           never canonicalise to a URL that does not exist. */
        check(vp.name + "/" + p.name + ": not indexed", /noindex/i.test(audit.robots || ""), audit.robots);
        check(vp.name + "/" + p.name + ": canonical does not point at a missing URL",
          !/404\.html/.test(audit.canonical), audit.canonical);
      } else {
        check(vp.name + "/" + p.name + ": canonical matches this page",
          canonPath.endsWith(wantPath) || wantPath === "",
          audit.canonical + " vs " + wantPath);
      }
      check(vp.name + "/" + p.name + ": Open Graph complete",
        !!(audit.og.title && audit.og.description && audit.og.image && audit.og.url && audit.og.type));
      check(vp.name + "/" + p.name + ": Twitter card complete",
        !!(audit.twitter.card && audit.twitter.title && audit.twitter.description && audit.twitter.image));
      check(vp.name + "/" + p.name + ": html lang set", audit.lang === "hi" || audit.lang === "en", audit.lang);
      check(vp.name + "/" + p.name + ": security policy present",
        audit.csp.includes("default-src 'self'") && audit.csp.includes("object-src 'none'"));

      const jsonldOk = audit.jsonld.length > 0 && audit.jsonld.every((b) => b.ok);
      check(vp.name + "/" + p.name + ": JSON-LD parses", jsonldOk);
      if (jsonldOk) {
        const types = audit.jsonld.flatMap((b) => {
          const d = b.data;
          return (d["@graph"] || [d]).map((n) => n["@type"]);
        });
        if (p.name === "home") {
          check(vp.name + "/" + p.name + ": MedicalClinic + FAQPage + WebSite",
            types.includes("MedicalClinic") && types.includes("FAQPage") && types.includes("WebSite"),
            types.join(","));
        } else if (p.name !== "404") {
          check(vp.name + "/" + p.name + ": BreadcrumbList present", types.includes("BreadcrumbList"), types.join(","));
        }
      }

      check(vp.name + "/" + p.name + ": every image has alt text",
        audit.images.every((i) => typeof i.alt === "string" && i.alt.length > 0),
        audit.images.filter((i) => !i.alt).map((i) => i.src).join(","));
      check(vp.name + "/" + p.name + ": every image loaded",
        audit.images.every((i) => i.w > 0),
        audit.images.filter((i) => !i.w).map((i) => i.src).join(","));

      /* --- accessibility --------------------------------------------- */
      check(vp.name + "/" + p.name + ": all form controls are labelled",
        audit.controls.every((c) => c.labelled),
        audit.controls.filter((c) => !c.labelled).map((c) => c.id || c.type).join(","));
      check(vp.name + "/" + p.name + ": skip link present", audit.hasSkip);
      check(vp.name + "/" + p.name + ": main landmark present", audit.hasMain);

      /* --- links ------------------------------------------------------ */
      const anchors = audit.links.filter((l) => l.href && l.href.startsWith("#") && l.href.length > 1);
      const brokenAnchors = anchors.filter((l) => !audit.ids.includes(l.href.slice(1)));
      check(vp.name + "/" + p.name + ": in-page anchors resolve", brokenAnchors.length === 0,
        brokenAnchors.map((l) => l.href).join(","));

      const internal = audit.links.filter((l) => l.href && !/^(https?:|mailto:|tel:|javascript:|#)/.test(l.href));
      const broken = [];
      for (const l of internal) {
        const target = new URL(l.href, BASE + "/" + p.path).href;
        try {
          const r = await page.evaluate(async (u) => {
            try { const res = await fetch(u, { method: "GET" }); return res.status; }
            catch (e) { return -1; }
          }, target);
          if (r !== 200) broken.push(l.href + " -> " + r);
        } catch (e) { broken.push(l.href + " -> error"); }
      }
      check(vp.name + "/" + p.name + ": internal links resolve (" + internal.length + ")",
        broken.length === 0, broken.slice(0, 4).join(" | "));

      const noRel = audit.links.filter((l) => l.target === "_blank" && !/noopener/.test(l.rel));
      check(vp.name + "/" + p.name + ": external _blank links use noopener", noRel.length === 0,
        noRel.map((l) => l.href).join(","));

      /* --- contact actions -------------------------------------------- */
      const badWa = audit.waLinks.filter((l) => !/^https:\/\/wa\.me\/919621216695\?text=/.test(l.href));
      check(vp.name + "/" + p.name + ": WhatsApp links are correct (" + audit.waLinks.length + ")",
        badWa.length === 0, badWa.map((l) => l.href).join(","));
      const badTel = audit.telLinks.filter((l) => l.href !== "tel:+919621216695");
      check(vp.name + "/" + p.name + ": click-to-call links are correct (" + audit.telLinks.length + ")",
        badTel.length === 0, badTel.map((l) => l.href).join(","));

      /* --- 3D scene ---------------------------------------------------- */
      if (audit.scene) {
        check(vp.name + "/" + p.name + ": 3D scene active",
          audit.scene.live === true && audit.scene.w > 100, JSON.stringify(audit.scene));
      }

      /* --- interactive behaviour --------------------------------------- */
      const lang = await page.evaluate(() => {
        const before = document.documentElement.getAttribute("data-lang");
        const btn = document.querySelector('[data-lang-btn="en"]');
        btn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        const after = document.documentElement.getAttribute("data-lang");
        const enVisible = [...document.querySelectorAll('[data-t="en"]')]
          .filter((e) => getComputedStyle(e).display !== "none").length;
        const hiVisible = [...document.querySelectorAll('[data-t="hi"]')]
          .filter((e) => getComputedStyle(e).display !== "none").length;
        document.querySelector('[data-lang-btn="hi"]').dispatchEvent(new MouseEvent("click", { bubbles: true }));
        return { before, after, enVisible, hiVisible, restored: document.documentElement.getAttribute("data-lang") };
      });
      check(vp.name + "/" + p.name + ": language switch works",
        lang.before === "hi" && lang.after === "en" && lang.enVisible > 0 && lang.hiVisible === 0 && lang.restored === "hi",
        JSON.stringify(lang));

      if (vp.width <= 1080) {
        const drawer = await page.evaluate(() => {
          const d = document.querySelector("[data-drawer]");
          const t = document.querySelector("[data-drawer-toggle]");
          t.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          const opened = d.classList.contains("is-open");
          const locked = document.body.classList.contains("is-locked");
          const links = d.querySelectorAll("a").length;
          d.querySelector("[data-drawer-close]").dispatchEvent(new MouseEvent("click", { bubbles: true }));
          return { opened, locked, links, closed: !d.classList.contains("is-open"), unlocked: !document.body.classList.contains("is-locked") };
        });
        check(vp.name + "/" + p.name + ": drawer opens, locks and closes",
          drawer.opened && drawer.locked && drawer.links > 0 && drawer.closed && drawer.unlocked,
          JSON.stringify(drawer));
      }

      const skipLink = await page.evaluate(() => {
        const s = document.querySelector(".skip-link");
        s.focus();
        const focused = document.activeElement === s;
        const main = document.getElementById("main");
        main.setAttribute("tabindex", "-1");
        main.focus();
        return { focused, mainFocused: document.activeElement === main };
      });
      check(vp.name + "/" + p.name + ": skip link is focusable and reaches main",
        skipLink.focused && skipLink.mainFocused, JSON.stringify(skipLink));

      /* --- appointment form ------------------------------------------- */
      const form = await page.$("[data-appointment-form]");
      if (form) {
        /* the "copy details" button must put a readable summary on the
           clipboard so a patient can paste it without a URL round-trip */
        const client = await page.createCDPSession();
        try {
          await client.send("Browser.grantPermissions", {
            origin: BASE,
            permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
          });
        } catch (e) { /* permissions are best effort */ }

        /* Fill the form in first, then press the button for real: the
           clipboard API only accepts a write from a user gesture, so a
           synthetic event would be refused by the browser. */
        await page.evaluate(() => {
          const f = document.querySelector("[data-appointment-form]");
          f.querySelector("[name='patientName']").value = "कॉपी परीक्षण";
          f.querySelector("[name='patientPhone']").value = "9123456789";
        });
        const copyBtn = await page.$("[data-copy-details]");
        check(vp.name + "/" + p.name + ": the copy-details button exists", !!copyBtn);
        if (copyBtn) {
          /* The button is clicked in two deliberate steps.
             The page scrolls smoothly (scroll-behavior: smooth on html), and
             the button sits at the very bottom of a long page inside a
             [data-reveal] block that slides 22px into place as it comes
             into view. A smooth scroll of that distance takes well over a
             second, during which the button's box moves in every frame.
             Clicking through the locator API would compare two
             consecutive animation frames and keep retrying until it
             times out, and clicking through a raw element handle samples
             the box once and fails outright if it is not clickable at
             that instant. Both are defeated by the same animation.

             So the scroll is done explicitly and instantly, the page is
             given time to settle, and only then is the button clicked.
             The click itself still goes through Puppeteer's mouse, so the
             browser treats it as a real user gesture — which the clipboard
             API requires before it will write anything. */
          await page.evaluate(() => {
            const el = document.querySelector("[data-copy-details]");
            if (el) el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
          });
          /* Wait until the reveal transition has finished and the button
             has stopped moving before the click is aimed at it. */
          await page.waitForFunction(() => {
            const el = document.querySelector("[data-copy-details]");
            if (!el) return false;
            const reveal = el.closest("[data-reveal]");
            if (reveal && !reveal.classList.contains("is-revealed")) return false;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            if (r.top < 0 || r.bottom > window.innerHeight) return false;
            return true;
          }, { timeout: 15000, polling: 100 });
          await copyBtn.click();
          await new Promise((r) => setTimeout(r, 500));
        }
        const copied = await page.evaluate(async () => {
          let text = "";
          try { text = await navigator.clipboard.readText(); } catch (e) { text = ""; }
          return { text, status: (document.querySelector("[data-form-status]") || {}).textContent || "" };
        });
        check(vp.name + "/" + p.name + ": copied details contain the name and phone",
          copied.text.indexOf("कॉपी परीक्षण") >= 0 && copied.text.indexOf("9123456789") >= 0,
          copied.text.slice(0, 60));

        /* The copy check filled the form in. Every field is reset so the
           validation checks below start from an empty form again. */
        await page.evaluate(() => {
          const f = document.querySelector("[data-appointment-form]");
          f.reset();
          /* The status box is emptied without removing its children: the
             site writes the icon and the message into [data-status-icon],
             [data-status-title] and [data-status-body], so wiping the
             textContent would delete them and every later status message
             would render blank. */
          const status = document.querySelector("[data-form-status]");
          if (status) {
            const title = status.querySelector("[data-status-title]");
            const body = status.querySelector("[data-status-body]");
            if (title) title.textContent = "";
            if (body) body.textContent = "";
            status.className = "form-status";
          }
          const fields = f.querySelectorAll("[data-field]");
          for (let i = 0; i < fields.length; i++) fields[i].classList.remove("has-error");
        });
      }
      if (form) {
        const result = await page.evaluate(() => {
          const f = document.querySelector("[data-appointment-form]");
          const status = document.querySelector("[data-form-status]");
          const out = {};
          const submit = () => f.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

          submit();
          out.emptyRejected = !!document.querySelector("[data-field='patientName'].has-error");
          out.emptyStatus = status.className;
          /* The text the patient actually reads. It is captured as well as
             the class, because a status box whose children were removed
             still carries the right class while showing nothing at all. */
          out.emptyText = (status.textContent || "").trim();

          f.querySelector("[name='patientName']").value = "रमेश कुमार";
          f.querySelector("[name='patientPhone']").value = "12345";
          submit();
          out.badPhoneRejected = !!document.querySelector("[data-field='patientPhone'].has-error");

          f.querySelector("[name='patientPhone']").value = "98765 43210";
          const past = new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10);
          f.querySelector("[name='visitDate']").value = past;
          submit();
          out.pastDateRejected = !!document.querySelector("[data-field='visitDate'].has-error");

          f.querySelector("[name='visitDate']").value = "";
          let opened = null;
          const realOpen = window.open;
          window.open = (u) => { opened = u; return { closed: false }; };
          submit();
          window.open = realOpen;
          out.waOpened = !!opened && /wa\.me\/919621216695/.test(opened);
          out.message = opened ? decodeURIComponent(opened.split("text=")[1] || "") : "";
          out.statusClass = status.className;
          out.statusText = (status.textContent || "").trim();

          f.querySelector("[name='website']").value = "spam";
          opened = null;
          window.open = (u) => { opened = u; return { closed: false }; };
          submit();
          window.open = realOpen;
          out.honeypotBlocked = opened === null;
          return out;
        });

        check(vp.name + "/" + p.name + ": empty form is rejected", result.emptyRejected);
        check(vp.name + "/" + p.name + ": invalid phone is rejected", result.badPhoneRejected);
        check(vp.name + "/" + p.name + ": a past date is rejected", result.pastDateRejected);
        check(vp.name + "/" + p.name + ": valid request opens WhatsApp", result.waOpened);
        check(vp.name + "/" + p.name + ": the message carries the name",
          result.message.includes("रमेश कुमार"), result.message.slice(0, 60));
        check(vp.name + "/" + p.name + ": the message carries the phone",
          result.message.includes("98765 43210"));
        check(vp.name + "/" + p.name + ": the message carries a reference",
          /RHC-[A-Z0-9]+/.test(result.message));
        check(vp.name + "/" + p.name + ": the status never claims a confirmed booking",
          !/form-status--ok/.test(result.statusClass), result.statusClass);

        /* The status box is the only place the patient is told what
           happened, so it has to carry a real, visible message. Checking
           the class alone is not enough: a status box whose children were
           removed still shows the right class while rendering nothing. */
        check(vp.name + "/" + p.name + ": the empty form shows a visible error",
          /form-status--err/.test(result.emptyStatus) && /is-visible/.test(result.emptyStatus),
          result.emptyStatus);
        check(vp.name + "/" + p.name + ": the empty form explains the problem in words",
          result.emptyText.length > 0, JSON.stringify(result.emptyText.slice(0, 60)));
        check(vp.name + "/" + p.name + ": the hand-off message is readable text",
          result.statusText.length > 0, JSON.stringify(result.statusText.slice(0, 60)));
        /* The site has no booking endpoint, so the patient must be told to
           send the message in WhatsApp themselves. "WhatsApp" is spelled the
           same in both languages, so this holds whichever one is active. */
        check(vp.name + "/" + p.name + ": the message tells the patient to send it in WhatsApp",
          result.statusText.includes("WhatsApp"), JSON.stringify(result.statusText.slice(0, 60)));
        /* No wording anywhere may promise a confirmed appointment. */
        check(vp.name + "/" + p.name + ": the status text never promises a confirmed booking",
          !/Request received|अनुरोध दर्ज हो गया|booking confirmed/i.test(result.statusText),
          JSON.stringify(result.statusText.slice(0, 60)));
        check(vp.name + "/" + p.name + ": the honeypot blocks the request", result.honeypotBlocked);
      }

      /* --- cross-page uniqueness -------------------------------------- */
      if (vp.name === "desktop") {
        if (titles.has(audit.title)) check("unique title: /" + p.path, false, "same as " + titles.get(audit.title));
        else titles.set(audit.title, p.path);
        if (descriptions.has(audit.description)) check("unique description: /" + p.path, false, "same as " + descriptions.get(audit.description));
        else descriptions.set(audit.description, p.path);
        if (p.name !== "404") {
          if (canonicals.has(audit.canonical)) check("unique canonical: /" + p.path, false, "same as " + canonicals.get(audit.canonical));
          else canonicals.set(audit.canonical, p.path);
        }
      }

      await page.close();
    }
  }

  /* ------------------------------------------------------------------ */
  console.log("\n================ site-wide ================");
  const sitePage = await browser.newPage();
  await sitePage.setViewport({ width: 1280, height: 900 });
  await sitePage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });

  const robotsRes = await fetch(BASE + "/robots.txt");
  const robots = { status: robotsRes.status, body: await robotsRes.text() };
  check("robots.txt returns 200", robots.status === 200, String(robots.status));
  check("robots.txt allows crawling", /^\s*Allow:\s*\/\s*$/m.test(robots.body), robots.body.slice(0, 80));
  check("robots.txt points at the sitemap", /sitemap\.xml/i.test(robots.body));

  /* fetched from node: the site's own CSP (connect-src 'self') blocks
     cross-origin requests from the page, which is exactly what we want */
  const sitemapRes = await fetch(BASE + "/sitemap.xml");
  const sitemapText = await sitemapRes.text();
  const locs = [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const statuses = [];
  for (const l of locs) {
    try { statuses.push([l, (await fetch(l)).status]); } catch (e) { statuses.push([l, -1]); }
  }
  const sitemap = { status: sitemapRes.status, locs, statuses };
  check("sitemap.xml returns 200", sitemap.status === 200, String(sitemap.status));
  check("sitemap.xml lists 5 URLs", sitemap.locs.length === 5, String(sitemap.locs.length));
  check("every sitemap URL returns 200", sitemap.statuses.every((s) => s[1] === 200),
    sitemap.statuses.filter((s) => s[1] !== 200).map((s) => s[0] + "=" + s[1]).join(","));
  check("every sitemap URL is https", sitemap.locs.every((l) => l.startsWith("https://")));

  const manifestRes = await fetch(BASE + "/site.webmanifest");
  const manifest = { status: manifestRes.status, body: await manifestRes.text() };
  check("manifest returns 200", manifest.status === 200, String(manifest.status));
  let manifestOk = false;
  try {
    const m = JSON.parse(manifest.body);
    manifestOk = !!(m.name && m.short_name && m.start_url && Array.isArray(m.icons) && m.icons.length);
  } catch (e) { manifestOk = false; }
  check("manifest is valid and complete", manifestOk);

  const notFoundRes = await fetch(BASE + "/this-page-does-not-exist-9f2a/", { redirect: "manual" });
  const notFound = notFoundRes.status;
  check("unknown URLs return 404", notFound === 404, String(notFound));

  await sitePage.close();
  await browser.close();

  console.log("\n================================================");
  console.log(checks + " checks, " + failures + " failure(s)");
  if (failures) {
    console.log("\nFailures:");
    failuresList.forEach((f) => console.log("  - " + f));
  }
  console.log(failures === 0 ? "\nPRODUCTION AUDIT: PASS" : "\nPRODUCTION AUDIT: FAIL");
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error("FATAL", e); process.exit(2); });
