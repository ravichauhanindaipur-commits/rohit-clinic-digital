const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");

const OUT = process.env.SHOT_DIR || path.join(__dirname, "..", "..", ".shots");
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const CHROME = process.env.CHROME_PATH || "/data/data/com.termux/files/usr/bin/chromium-browser";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000, dsf: 1, mobile: false },
  { name: "tablet", width: 820, height: 1180, dsf: 1, mobile: true },
  { name: "mobile", width: 390, height: 844, dsf: 2, mobile: true },
];
const PAGES = ["", "services/", "appointment/", "contact/", "indaipur/", "404.html"];

let failures = 0;
const log = (ok, msg) => { console.log((ok ? "  PASS  " : "  FAIL  ") + msg); if (!ok) failures++; };
const skip = (msg) => console.log("  SKIP  " + msg);

const ARGS = ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage",
  "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars"];

async function newBrowser() {
  return puppeteer.launch({ executablePath: CHROME, headless: true, args: ARGS });
}

(async () => {
  const consoleErrors = [];
  const failedRequests = [];

  for (const vp of VIEWPORTS) {
    console.log("\n########## " + vp.name + " (" + vp.width + "x" + vp.height + ") ##########");
    for (const p of PAGES) {
      // a fresh browser per page: this headless build only allows a couple of
      // live WebGL contexts per renderer process
      const browser = await newBrowser();
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height, deviceScaleFactor: vp.dsf, isMobile: vp.mobile, hasTouch: vp.mobile });
      page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${vp.name}/${p}: ${m.text()}`); });
      page.on("pageerror", (e) => consoleErrors.push(`${vp.name}/${p}: pageerror ${e.message}`));
      page.on("requestfailed", (r) => failedRequests.push(`${vp.name}/${p}: ${r.url()} ${r.failure() && r.failure().errorText}`));

      await page.goto(BASE + "/" + p, { waitUntil: "networkidle2", timeout: 45000 });
      await new Promise((r) => setTimeout(r, 1400));

      const m = await page.evaluate(() => {
        const c = document.querySelector("[data-scene]");
        let webglAvailable = null;
        try { webglAvailable = !!document.createElement("canvas").getContext("webgl"); } catch (e) { webglAvailable = false; }
        return {
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
          h1: document.querySelectorAll("h1").length,
          desc: (document.querySelector('meta[name="description"]') || {}).content || "",
          canonical: (document.querySelector("link[rel=canonical]") || {}).href || "",
          jsonld: document.querySelectorAll('script[type="application/ld+json"]').length,
          imgsNoAlt: Array.from(document.images).filter((i) => !i.getAttribute("alt")).length,
          waBad: Array.from(document.querySelectorAll("[data-wa-link]")).map((a) => a.getAttribute("href")).filter((h) => !/^https:\/\/wa\.me\/919621216695/.test(h)).length,
          telBad: Array.from(document.querySelectorAll("[data-phone-link]")).map((a) => a.getAttribute("href")).filter((h) => h !== "tel:+919621216695").length,
          hasCanvas: !!c,
          sceneSized: c ? (c.width !== 300 || c.height !== 150) : null,
          orb: !!document.querySelector(".hero__orb"),
          webglAvailable,
        };
      });

      log(m.scrollW <= m.clientW + 1, `${vp.name}/${p}: no horizontal overflow (${m.scrollW} vs ${m.clientW})`);
      log(m.h1 === 1, `${vp.name}/${p}: exactly one h1`);
      log(m.desc.length >= 120 && m.desc.length <= 160, `${vp.name}/${p}: meta description ${m.desc.length} chars`);
      log(m.canonical.startsWith("https://"), `${vp.name}/${p}: canonical present`);
      log(m.jsonld >= 1, `${vp.name}/${p}: JSON-LD blocks ${m.jsonld}`);
      log(m.imgsNoAlt === 0, `${vp.name}/${p}: all images have alt`);
      log(m.waBad === 0, `${vp.name}/${p}: all WhatsApp links correct`);
      log(m.telBad === 0, `${vp.name}/${p}: all tel links correct`);
      if (m.hasCanvas) {
        if (!m.webglAvailable) {
          skip(`${vp.name}/${p}: WebGL unavailable in this headless build`);
        } else if (vp.width <= 680) {
          /* constrained devices must not build the WebGL context up front */
          log(m.sceneSized === false, `${vp.name}/${p}: 3D deferred until interaction`);
          await page.evaluate(() => {
            const stage = document.querySelector("[data-hero-stage]") || document.querySelector("[data-scene]");
            stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          });
          await new Promise((r) => setTimeout(r, 1800));
          const after = await page.evaluate(() => {
            const c = document.querySelector("[data-scene]");
            return { sized: (c.width !== 300 || c.height !== 150), w: c.width, h: c.height, live: c.classList.contains("is-live") };
          });
          if (after.sized === true) {
            log(true, `${vp.name}/${p}: 3D built on first interaction`);
          } else {
            const ctxOk = await page.evaluate(() => {
              const c = document.querySelector("[data-scene]");
              try { return !!c.getContext("webgl"); } catch (e) { return false; }
            });
            if (ctxOk) log(false, `${vp.name}/${p}: 3D built on first interaction`);
            else skip(`${vp.name}/${p}: WebGL context unavailable in this headless build`);
          }
        } else {
          log(m.sceneSized === true, `${vp.name}/${p}: 3D engine sized and rendered the canvas`);
        }
        log(m.orb === true, `${vp.name}/${p}: CSS 3D fallback orb present`);
      }

      if (vp.width <= 1080) {
        await page.click("[data-drawer-toggle]");
        await new Promise((r) => setTimeout(r, 900));
        const open = await page.evaluate(() => document.querySelector("[data-drawer]").classList.contains("is-open"));
        log(open, `${vp.name}/${p}: mobile drawer opens`);
        await page.evaluate(() => document.querySelector("[data-drawer-close]").click());
        await new Promise((r) => setTimeout(r, 600));
        const closed = await page.evaluate(() => !document.querySelector("[data-drawer]").classList.contains("is-open"));
        log(closed, `${vp.name}/${p}: mobile drawer closes`);
      }

      await page.screenshot({ path: path.join(OUT, `${vp.name}-${p.replace(/\//g, "_") || "home"}.png`) });
      await browser.close();
    }
  }

  console.log("\n########## console / network ##########");
  log(consoleErrors.length === 0, "no console errors" + (consoleErrors.length ? " :: " + consoleErrors.slice(0, 6).join(" | ") : ""));
  const realFails = failedRequests.filter((f) => !/google\.com|gstatic|doubleclick|maps\.google/.test(f));
  log(realFails.length === 0, "no failed local requests" + (realFails.length ? " :: " + realFails.slice(0, 6).join(" | ") : ""));

  console.log("\n" + (failures === 0 ? "ALL BROWSER TESTS PASSED" : failures + " BROWSER TEST FAILURE(S)"));
  console.log("screenshots in " + OUT);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error("FATAL", e); process.exit(2); });
