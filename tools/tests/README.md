# Test suite

Optional developer tooling for the Rohit Clinic Digital website. The site
itself has **no runtime dependencies** — these tests are only needed when
changing the code.

```bash
npm install jsdom puppeteer-core        # dev-only
python3 -m http.server 8765 --bind 127.0.0.1 &

node tools/tests/dom.test.js          # DOM behaviour: nav, drawer, language,
                                      # appointment validation, spam trap
node tools/tests/scene3d.test.js      # WebGL engine against a mock context
node tools/tests/projection.test.js   # 3D projection maths (does it fit?)
node tools/tests/visual.test.js       # real browser: reads the pixels the hero
                                      # 3D canvas actually produced
node tools/tests/browser.test.js      # real browser: layout, a11y, links,
                                      # console errors on 6 pages x 3 viewports
node tools/tests/scene-backend.test.js # forces the WebGL backend and checks
                                      # that the GPU path really runs
node tools/tests/production-audit.test.js # full production audit: every page at
                                      # every viewport, links, actions, forms,
                                      # SEO, sitemap, robots and security
node tools/tests/security.test.js    # proves the CSP is enforced, no inline
                                      # scripts or handlers, no data storage
```

| File | What it covers |
| --- | --- |
| `dom.test.js` | Loads every page in jsdom and asserts: contact links come from the config, the language switch hides/shows the right copy, the mobile drawer opens/closes and locks the body, the appointment form rejects empty input and invalid phone numbers, opens WhatsApp with a pre-filled message, shows no false confirmation, and blocks the honeypot. |
| `scene3d.test.js` | Runs `assets/js/scene3d.js` against a mock WebGL context: checks the shader/program setup, that the helix is drawn in a single call, that matrices contain no non-finite values, that the low-power tier works and that a missing WebGL implementation returns `null` instead of throwing. |
| `projection.test.js` | Recomputes the scene's matrix pipeline and verifies the helix fits inside the viewport at every aspect ratio and extends past the photo card. |
| `visual.test.js` | The visual counterpart of looking at the hero by eye: it reads the pixels the hero canvas produced and asserts that the 3D layer is really there (thousands of painted pixels), that it spans the frame in both directions, that it uses the brand teal and gold accents, that the canvas is square and centred on its stage, and that a visible part of the scene actually shows around the portrait card. It also reports whether the platform can render WebGL, so the backend choice is never silently wrong. |
| `scene-backend.test.js` | Pins the renderer to WebGL (by patching the configuration on the wire) and asserts that the GPU path really runs: the script loads, a context is created, the canvas is sized, no GL or JavaScript errors occur and a context loss is survived. On a platform that cannot rasterise WebGL at all it instead asserts that the site notices, falls back to the Canvas 2D backend and still paints the scene. |
| `production-audit.test.js` | The full production audit: every published page at mobile, tablet and desktop widths — clean console, no overflow, usable tap targets, correct metadata and structured data, unique titles and canonicals, resolvable internal links and anchors, correct WhatsApp and click-to-call targets, the full appointment validation and hand-off flow, the language switch, the drawer, the skip link, plus sitemap, robots.txt, manifest and the 404 status. |
| `security.test.js` | Checks that the declared hardening is really in force: the same strict CSP on every page, inline scripts and third-party scripts actually refused by the browser, no eval, no inline event handlers, `rel="noopener"` on cross-origin links, titled and lazy map frames, no cookies or storage writes, and HTTPS with HSTS. |
| `browser.test.js` | Drives real Chromium over every page at desktop, tablet and mobile widths: no horizontal overflow, one `<h1>`, meta description length, canonical, JSON-LD, image alt text, correct `tel:`/WhatsApp links, the drawer, the 3D scene behaviour and a clean console. Point it at a live deployment with `BASE=https://…`. |

The environment-independent gate is `python tools/check-site.py`, which needs no
Node.js at all and validates markup, SEO, structured data, accessibility,
internal links, assets and JavaScript syntax.
