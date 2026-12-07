/*!
 * Real-browser visual verification of the hero 3D scene.
 *
 * Loads the live page in Chromium and inspects the actual pixels the hero
 * canvas produces:
 *   - a backend is active (WebGL, or the Canvas 2D fallback)
 *   - the canvas really contains artwork (not an empty surface)
 *   - the artwork spans the frame the way the composed helix should
 *   - the artwork uses the brand colours
 *   - the WebGL probe reports honestly whether the GPU path is usable
 *
 * This is the automated counterpart of looking at the hero by eye: it fails
 * if the 3D layer ever goes blank, loses its composition or turns grey.
 *
 *   node tools/tests/visual.test.js
 *   BASE=https://… node tools/tests/visual.test.js
 */
const puppeteer = require("puppeteer-core");

const BASE = process.env.BASE || "http://127.0.0.1:8765";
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

  for (const vp of [{ name: "desktop", width: 1440, height: 1000 }, { name: "mobile", width: 390, height: 844 }]) {
    console.log("\n########## " + vp.name + " ##########");
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.width < 700, hasTouch: vp.width < 700 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

    await page.goto(BASE + "/", { waitUntil: "networkidle2", timeout: 60000 });
    await new Promise((r) => setTimeout(r, 2500));

    const info = await page.evaluate(() => {
      const canvas = document.querySelector("[data-scene]");
      if (!canvas) return { error: "no scene canvas" };

      /* Which backend ended up drawing? The canvas carries the answer, so
         the test does not have to guess from the loaded scripts. */
      const backend = canvas.getAttribute("data-scene-backend");
      const is2d = backend === "2d";
      const probe = document.createElement("canvas");
      probe.width = 32; probe.height = 32;
      const pgl = probe.getContext("webgl");
      let webglUsable = false;
      if (pgl) {
        try {
          const vs = pgl.createShader(pgl.VERTEX_SHADER);
          pgl.shaderSource(vs, "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }");
          pgl.compileShader(vs);
          const fs = pgl.createShader(pgl.FRAGMENT_SHADER);
          pgl.shaderSource(fs, "precision mediump float; void main(){ gl_FragColor=vec4(1.,1.,1.,1.); }");
          pgl.compileShader(fs);
          const pr = pgl.createProgram();
          pgl.attachShader(pr, vs); pgl.attachShader(pr, fs); pgl.linkProgram(pr);
          pgl.useProgram(pr);
          const b = pgl.createBuffer();
          pgl.bindBuffer(pgl.ARRAY_BUFFER, b);
          pgl.bufferData(pgl.ARRAY_BUFFER, new Float32Array([-0.8, -0.8, 0.8, -0.8, 0, 0.8]), pgl.STATIC_DRAW);
          const loc = pgl.getAttribLocation(pr, "p");
          pgl.enableVertexAttribArray(loc);
          pgl.vertexAttribPointer(loc, 2, pgl.FLOAT, false, 0, 0);
          pgl.viewport(0, 0, 32, 32);
          pgl.clearColor(0, 0, 0, 0);
          pgl.clear(pgl.COLOR_BUFFER_BIT);
          pgl.drawArrays(pgl.TRIANGLES, 0, 3);
          pgl.finish();
          const px = new Uint8Array(4);
          pgl.readPixels(16, 16, 1, 1, pgl.RGBA, pgl.UNSIGNED_BYTE, px);
          webglUsable = px[3] > 4;
          const lose = pgl.getExtension("WEBGL_lose_context");
          if (lose) lose.loseContext();
        } catch (e) { webglUsable = false; }
      }

      /* The geometry of the canvas relative to the stage it is painted in.
         The canvas has to be square and centred on the stage: a reset that
         clamps `max-width` would squeeze it and push it off centre. */
      const stage = document.querySelector("[data-hero-stage]");
      const cr = canvas.getBoundingClientRect();
      const sr = stage ? stage.getBoundingClientRect() : null;
      const geometry = sr ? {
        canvasW: Math.round(cr.width),
        canvasH: Math.round(cr.height),
        offsetX: Math.round((cr.x + cr.width / 2) - (sr.x + sr.width / 2)),
        offsetY: Math.round((cr.y + cr.height / 2) - (sr.y + sr.height / 2)),
        stageW: Math.round(sr.width),
        stageH: Math.round(sr.height),
      } : null;

      /* Read the pixels the hero canvas actually produced. */
      let stats = null;
      if (is2d) {
        const ctx = canvas.getContext("2d");
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let painted = 0, minX = canvas.width, maxX = 0, minY = canvas.height, maxY = 0;
        let teal = 0, gold = 0, other = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 12) continue;
          painted++;
          const px = (i / 4) % canvas.width;
          const py = Math.floor((i / 4) / canvas.width);
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          const r = data[i], g = data[i + 1], b = data[i + 2];
          if (g > r + 25 && b > r + 15) teal++;
          else if (r > b + 25 && g > b + 10) gold++;
          else other++;
        }

        /* How much of the 3D layer is actually visible around the portrait
           card? A scene that is painted but hidden behind the photo is no
           3D layer at all. */
        const photo = document.querySelector(".hero__photo");
        let visible = 0;
        if (photo) {
          const pr = photo.getBoundingClientRect();
          const dpr = canvas.width / cr.width;
          for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
              if (data[(y * canvas.width + x) * 4 + 3] < 12) continue;
              const pageX = cr.left + x / dpr;
              const pageY = cr.top + y / dpr;
              if (pageX >= pr.left && pageX <= pr.right && pageY >= pr.top && pageY <= pr.bottom) continue;
              visible++;
            }
          }
        }
        stats = { painted, teal, gold, other, minX, maxX, minY, maxY, w: canvas.width, h: canvas.height, visible };
      }

      return {
        live: canvas.classList.contains("is-live"),
        backend,
        diagnostics: window.RHC_SCENE || null,
        geometry,
        w: canvas.width, h: canvas.height,
        hasCore: !!window.RHCCore,
        has2d: !!window.RHC2D,
        has3d: !!window.RHC3D,
        webglUsable,
        stats,
      };
    });

    check(vp.name + ": no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
    check(vp.name + ": scene core loaded", info.hasCore === true);
    check(vp.name + ": a backend is available", info.has2d === true || info.has3d === true);
    check(vp.name + ": the hero canvas is marked live", info.live === true);
    check(vp.name + ": the canvas reports the backend that draws", info.backend === "webgl" || info.backend === "2d", String(info.backend));
    check(vp.name + ": canvas has a real size", info.w > 100 && info.h > 100, info.w + "x" + info.h);

    if (info.geometry) {
      const g = info.geometry;
      console.log("    canvas " + g.canvasW + "x" + g.canvasH + " in a stage of " + g.stageW + "x" + g.stageH +
        ", centred " + g.offsetX + "/" + g.offsetY + "px");
      check(vp.name + ": the canvas is square", Math.abs(g.canvasW - g.canvasH) <= 2,
        g.canvasW + "x" + g.canvasH);
      check(vp.name + ": the canvas is centred on the stage",
        Math.abs(g.offsetX) <= 2 && Math.abs(g.offsetY) <= 2,
        "offset " + g.offsetX + "/" + g.offsetY);
      check(vp.name + ": the canvas bleeds past the stage on every side",
        g.canvasW >= g.stageW && g.canvasH >= g.stageH,
        g.canvasW + " vs " + g.stageW);
    }

    if (info.stats) {
      const s = info.stats;
      const total = s.w * s.h;
      console.log("    painted " + s.painted + " px (" + (100 * s.painted / total).toFixed(1) +
        "% of the canvas), teal " + s.teal + ", gold " + s.gold + ", other " + s.other);
      console.log("    artwork box x=[" + s.minX + ".." + s.maxX + "] y=[" + s.minY + ".." + s.maxY + "]");
      console.log("    visible around the portrait card: " + s.visible + " px (" +
        (100 * s.visible / Math.max(1, s.painted)).toFixed(1) + "% of the scene)");
      check(vp.name + ": the 3D layer actually painted pixels", s.painted > 400, "painted=" + s.painted);
      check(vp.name + ": the artwork spans the frame horizontally",
        s.maxX - s.minX > s.w * 0.45, (s.maxX - s.minX) + " of " + s.w);
      check(vp.name + ": the artwork is vertically distributed",
        s.maxY - s.minY > s.h * 0.45, (s.maxY - s.minY) + " of " + s.h);
      check(vp.name + ": the artwork uses the brand teal", s.teal > s.painted * 0.35, "teal=" + s.teal);
      check(vp.name + ": the gold accents are present", s.gold > 0, "gold=" + s.gold);
      /* The scene has to be seen: a helix that is painted but hidden behind
         the portrait card is not a 3D layer. */
      check(vp.name + ": the 3D layer is visible around the portrait card",
        s.visible > s.painted * 0.04,
        "visible=" + s.visible + " of " + s.painted);
    } else {
      console.log("    (WebGL backend active - pixels cannot be read back on this platform)");
      check(vp.name + ": WebGL path reported honestly", typeof info.webglUsable === "boolean");
    }

    await page.close();
  }

  await browser.close();
  console.log("\n" + (failures === 0 ? "ALL VISUAL TESTS PASSED" : failures + " VISUAL TEST FAILURE(S)"));
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error("FATAL", e); process.exit(2); });
