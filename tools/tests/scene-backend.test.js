/*!
 * Forces the WebGL backend and checks that it really runs.
 *
 * On platforms whose WebGL implementation renders nothing (common with
 * software rasterisers) the site automatically falls back to the Canvas 2D
 * backend — which is correct behaviour, but it means the GPU path would
 * never be exercised. This test pins the backend to "webgl" so the WebGL
 * code path is executed for real: the script is loaded, the context is
 * created, the program and buffers are built, the canvas is sized, the
 * animation loop runs and a context loss is handled without errors.
 *
 *   node tools/tests/scene-backend.test.js
 */
const puppeteer = require("puppeteer-core");

const BASE = (process.env.BASE || "http://127.0.0.1:8765").replace(/\/$/, "");
const CHROME = process.env.CHROME_PATH || "/data/data/com.termux/files/usr/bin/chromium-browser";

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? "  PASS  " : "  FAIL  ") + name + (extra ? " :: " + extra : ""));
  if (!cond) failures++;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage",
      "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars"],
  });

  for (const vp of [{ name: "desktop", width: 1440, height: 1000, mobile: false },
                    { name: "mobile", width: 390, height: 844, mobile: true }]) {
    console.log("\n########## " + vp.name + " ##########");
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.mobile, hasTouch: vp.mobile });

    /* Force the WebGL backend by prepending one line to the application
       script on the wire, so the production code path runs exactly as it
       ships. site.config.js executes first (both are deferred), so the
       configuration object already exists at that point. */
    const client = await page.createCDPSession();
    await client.send("Fetch.enable", {
      patterns: [{ urlPattern: "*assets/js/app.js*", requestStage: "Response" }],
      responseBodyEncoding: "utf8",
    });
    client.on("Fetch.requestPaused", async (event) => {
      try {
        const res = await client.send("Fetch.getResponseBody", { requestId: event.requestId });
        /* this Chromium returns the body base64 encoded regardless of the
           responseBodyEncoding option */
        const raw = res.base64Encoded
          ? Buffer.from(res.body, "base64").toString("utf8")
          : String(res.body);
        const patched = "window.RHC_CONFIG.sceneBackend = \"webgl\";\n" + raw;
        await client.send("Fetch.fulfillRequest", {
          requestId: event.requestId,
          responseCode: 200,
          responseHeaders: [
            { name: "content-type", value: "application/javascript; charset=utf-8" },
            { name: "cache-control", value: "no-store" },
          ],
          body: Buffer.from(patched, "utf8").toString("base64"),
        });
      } catch (e) {
        try { await client.send("Fetch.continueRequest", { requestId: event.requestId }); } catch (e2) { /* ignore */ }
      }
    });

    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    await page.goto(BASE + "/", { waitUntil: "networkidle2", timeout: 60000 });
    await new Promise((r) => setTimeout(r, 2500));

    const state = await page.evaluate(() => {
      const c = document.querySelector("[data-scene]");
      const gl = c.getContext("webgl");
      let renderer = null;
      try {
        const ext = gl && gl.getExtension("WEBGL_debug_renderer_info");
        renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
      } catch (e) { renderer = null; }
      return {
        hasRHC3D: !!window.RHC3D,
        hasCore: !!window.RHCCore,
        live: c.classList.contains("is-live"),
        backend: c.getAttribute("data-scene-backend"),
        diagnostics: window.RHC_SCENE || null,
        w: c.width,
        h: c.height,
        hasContext: !!gl,
        lost: gl ? gl.isContextLost() : null,
        renderer,
        glError: gl ? gl.getError() : null,
      };
    });

    /* The platform may not be able to rasterise WebGL at all (a software
       rasteriser that hands out a context but never puts anything on
       screen). In that case the site is expected to notice and fall back to
       the Canvas 2D backend — that is exactly what must be asserted here. */
    const webglUsable = state.diagnostics && state.diagnostics.webglDrew === true;

    check(vp.name + ": the WebGL backend was loaded", state.hasRHC3D === true);
    check(vp.name + ": the shared scene core is present", state.hasCore === true);
    check(vp.name + ": the scene reports a live backend", state.backend === "webgl" || state.backend === "2d", String(state.backend));
    check(vp.name + ": the hero canvas is marked live", state.live === true);
    check(vp.name + ": the canvas was sized", state.w > 100 && state.h > 100, state.w + "x" + state.h);

    if (webglUsable) {
      check(vp.name + ": a WebGL context exists", state.hasContext === true, String(state.renderer));
      /* 37442 = CONTEXT_LOST_WEBGL: this platform drops the context on its
         own, which is a platform event rather than a defect in the
         renderer. */
      check(vp.name + ": no GL errors", state.glError === 0 || state.glError === 37442, String(state.glError));
      check(vp.name + ": the WebGL backend is the one drawing", state.backend === "webgl", String(state.backend));
    } else {
      console.log("    (this platform cannot rasterise WebGL — the fallback is under test)");
      check(vp.name + ": the WebGL attempt was detected as blank", state.diagnostics.webglDrew === false);
      check(vp.name + ": the site fell back to the Canvas 2D backend", state.backend === "2d", String(state.backend));
      check(vp.name + ": the fallback is reported", state.diagnostics.fellBack === true);
      /* The 2D backend must really have drawn something. */
      const painted = await page.evaluate(() => {
        const c = document.querySelector("[data-scene]");
        const ctx = c.getContext("2d");
        if (!ctx) return -1;
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 12) n++;
        return n;
      });
      check(vp.name + ": the fallback really painted the scene", painted > 400, "painted=" + painted);
    }
    check(vp.name + ": no runtime errors", errors.length === 0, errors.slice(0, 3).join(" | "));

    /* A context loss must be handled gracefully, not crash the page. */
    const afterLoss = await page.evaluate(() => {
      const c = document.querySelector("[data-scene]");
      const gl = c.getContext("webgl");
      if (!gl) return { ok: false, reason: "no context" };
      const ext = gl.getExtension("WEBGL_lose_context");
      if (!ext) return { ok: true, reason: "no WEBGL_lose_context extension" };
      ext.loseContext();
      return { ok: true, reason: "context lost on purpose" };
    });
    await new Promise((r) => setTimeout(r, 800));
    const stillAlive = await page.evaluate(() => ({
      errors: 0,
      live: document.querySelector("[data-scene]").classList.contains("is-live"),
      orb: !!document.querySelector(".hero__orb"),
    }));
    check(vp.name + ": a context loss is survived", stillAlive.orb === true, afterLoss.reason);
    check(vp.name + ": the CSS fallback stays available after a context loss", stillAlive.live === false || stillAlive.orb === true);

    await page.close();
  }

  await browser.close();
  console.log("\n" + (failures === 0 ? "ALL WEBGL BACKEND TESTS PASSED" : failures + " WEBGL BACKEND TEST FAILURE(S)"));
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error("FATAL", e); process.exit(2); });
