# Configuration & Content Guide — Rohit Clinic Digital

Everything a clinic administrator may need to change lives in
**`assets/js/site.config.js`**. Edit that file, commit, and every page picks the
change up automatically (phone, WhatsApp, e-mail and Maps links are generated
from it at runtime).

---

## 1. Verified details (already filled in)

These are the only contact details published by the site. No other number,
address, e-mail address or map pin has been invented.

| Field | Value | Where it is used |
| --- | --- | --- |
| Clinic name | Rohit Health Care Center | Header, footer, structured data |
| Doctor | Dr. Ravi Chauhan | Header, doctor panel, structured data |
| Role | General Physician & Health Consultant | Doctor panel, structured data |
| Phone | +91 96212 16695 | Click-to-call buttons, structured data |
| WhatsApp | 919621216695 | Floating button, WhatsApp buttons |
| Address | Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh, India | Contact card, footer, structured data |
| Hours | 9:00 AM – 8:00 PM, every day | Top bar, contact card, structured data |

**Where each value lives**

| Value | File and line |
| --- | --- |
| `phone`, `phoneDisplay`, `whatsapp` | `assets/js/site.config.js` → `contact` |
| `street`, `locality`, `district`, `region`, `full`, `fullHi` | `assets/js/site.config.js` → `address` |
| `display`, `displayHi`, `schema` | `assets/js/site.config.js` → `hours` |

---

## 2. Pending items — clearly marked placeholders

Three pieces of information have **not** been supplied, so they are left empty
in `assets/js/site.config.js` and documented here. Each one is a single line to
fill in; the site behaves correctly (and honestly) while it is empty.

`tools/check-site.py` now verifies that the `features` summary at the bottom of
`site.config.js` agrees with these three values, so the summary cannot quietly
drift out of date. It also checks that a configured booking endpoint is
reachable under the site's own Content-Security-Policy.

### 2.1 Booking backend endpoint — `bookingEndpoint: ""`

**Status: waiting for the clinic's own endpoint.**

While it is empty the appointment form prepares a WhatsApp message that the
patient reviews and sends, and it never claims a booking is confirmed — the
status panel says *request prepared*, not *confirmed*. Nothing is transmitted
by the website.

When a URL is configured the form POSTs JSON instead, so patient details never
travel inside a URL:

```json
{
  "reference": "RHC-XXXX",
  "name": "Patient name",
  "phone": "+919876543210",
  "preferredDate": "2026-01-20",
  "preferredTime": "सुबह 9–11 बजे",
  "reason": "optional text",
  "source": "/rohit-clinic-digital/appointment/",
  "submittedAt": "2026-01-01T10:00:00.000Z"
}
```

The endpoint must answer `2xx` for the request to be reported as *received*;
anything else shows a neutral error and offers the WhatsApp/call fallback.

**To complete it**

1. Point `bookingEndpoint` at the clinic's endpoint.
2. Add that origin to the `connect-src` directive of the
   `Content-Security-Policy` meta tag in `index.html` **and** in
   `tools/_pagekit.py`, then run `python tools/build-pages.py`.
3. If the endpoint needs a token, inject `bookingToken` at deploy time — never
   commit it (`.env` is already ignored).
4. Update `features.booking` to `"endpoint"`.

Steps 2 and 4 are enforced: `python tools/check-site.py` fails if the endpoint
host is missing from `connect-src`, or if `features.booking` still says
`"whatsapp"`.

### 2.2 Clinic e-mail address — `contact.email: ""`

**Status: no e-mail address has been published by the clinic.**

While it is empty the site shows **no e-mail link at all**: every element
marked `data-mail-link` is removed from the page, so there is no dead
`mailto:` link and no invented address. `tools/check-site.py` fails the build
if a `mailto:` link ever reaches a public page while no e-mail is configured.

**To complete it:** set `contact.email` and set `features.email` to `true`.
The contact card and the footer will then link to it automatically.

### 2.3 Exact Google Maps pin — `maps.pinUrl: ""` / `maps.embedPinUrl: ""`

**Status: the clinic has not supplied a verified pin.**

While they are empty the site links to an **area search** for
*Market Indaipur, Ramnagar, Ambedkar Nagar* and the page says so plainly:
"यह क्षेत्र के लिए मैप खोज है, सटीक क्लिनिक पिन नहीं" / *"this is a map search
for the area, not an exact clinic pin"*.

**To complete it**

1. Set `maps.pinUrl` to the clinic's Google Maps place URL (the "Share →
   Copy link" URL) and `maps.embedPinUrl` to its "Embed a map" URL.
2. Set `features.mapPin` to `true`.
3. If the embed URL uses a different host, add it to `frame-src` in the CSP
   (same two files as above).

### 2.4 What still needs an answer

Everything else on the site is finished and verified. Only the three values
above are missing, and each is a single line in `assets/js/site.config.js`.

| # | Value needed | Where it goes | Consequence while empty |
| --- | --- | --- | --- |
| 1 | Appointment API URL | `bookingEndpoint` | Requests are prepared for WhatsApp; nothing is transmitted |
| 2 | Clinic e-mail address | `contact.email` | No e-mail link is shown at all |
| 3 | Google Maps place + embed URL | `maps.pinUrl`, `maps.embedPinUrl` | Links point at an area search and say so plainly |

---

## 3. Editing content

### 3.1 Text (Hindi + English)

Every visible string exists in **both** languages inside the HTML:

```html
<span data-t="hi">हिन्दी वाला टेक्स्ट</span><span data-t="en">English text</span>
```

The language switch hides one of the two spans with CSS. Because both versions
stay in the HTML, search engines can index the English wording as well — which
is what makes the page rank for English queries such as
*“general physician in Indaipur”*.

Placeholders, `aria-label`s and `alt` texts are swapped by JavaScript:

```html
<input placeholder="पूरा नाम" data-ph-hi="पूरा नाम" data-ph-en="Full name">
<img alt="…" data-alt-hi="…" data-alt-en="…">
```

### 3.2 Services

The service list lives in two places and should be kept in sync:

* `index.html` — the nine service cards.
* `tools/build-pages.py` → `SERVICES` — the detailed catalogue on
  `services/index.html`.

Both feed the `availableService` structured data, so adding a service there
also improves the machine-readable description of the clinic.

### 3.3 FAQ

The homepage FAQ (visible `<details>` blocks) and the `FAQPage` JSON-LD in the
same file must contain the same questions and answers — search engines compare
them. The `services` page has its own FAQ generated from `faq` in
`tools/build-pages.py`.

### 3.4 Images

Drop new imagery in `assets/img/` and generate AVIF + WebP + JPG variants:

```bash
python3 - <<'PY'
from PIL import Image
im = Image.open("assets/img/new-photo.png").convert("RGB")
for w in (480, 800, 1200):
    r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    r.save(f"assets/img/new-photo-{w}.webp", "WEBP", quality=72, method=6)
    r.save(f"assets/img/new-photo-{w}.avif", "AVIF", quality=58)
im.save("assets/img/new-photo.jpg", "JPEG", quality=82, optimize=True, progressive=True)
PY
```

Always set `width`/`height` on the `<img>` (or use `aspect-ratio` in CSS) so the
layout does not shift while the image loads.

### 3.5 The 3D hero scene

The scene is defined once in `assets/js/scene-core.js` (the model, the camera
and the animation policy) and rendered by two interchangeable backends:

| File | Role |
| --- | --- |
| `assets/js/scene-core.js` | shared model, camera, lighting, animation policy |
| `assets/js/scene3d.js` | WebGL backend — one draw call for the whole helix |
| `assets/js/scene2d.js` | Canvas 2D backend — universal fallback |

`assets/js/app.js` picks the backend like this:

1. `webglWorks()` renders a test triangle on a throwaway canvas and reads the
   pixels back. A driver that hands out a context but never puts anything on
   screen fails this probe.
2. If the probe passes, the WebGL backend is loaded and the first real frame
   is **also** read back from the hero canvas. If that frame is blank the
   WebGL context is released, the canvas element is replaced by an identical
   fresh one (a canvas can only ever hold one context type) and the Canvas 2D
   backend takes over.
3. The hero therefore never shows an empty area, whichever path the device
   takes.

The chosen backend is recorded on the canvas element as
`data-scene-backend="webgl"` or `data-scene-backend="2d"`, and the same
information is available in the console as `window.RHC_SCENE`:

```js
window.RHC_SCENE = { backend, webglDrew, fellBack, lowPower };
```

To restyle the scene, change the palette and the geometry constants in
`scene-core.js` — both backends follow. `MODEL.radius` controls how far the
helix reaches past the portrait card, and `MODEL.height` how tall it is; the
camera fits the result to the canvas at every aspect ratio.

### 3.6 Choosing a backend explicitly

`assets/js/site.config.js` → `sceneBackend`:

| Value | Behaviour |
| --- | --- |
| `"auto"` (default) | Probe WebGL, fall back to Canvas 2D if it cannot render |
| `"webgl"` | Always try WebGL first |
| `"2d"` | Always use the Canvas 2D backend |

Use `"2d"` if a device's WebGL driver misbehaves.

---

## 4. Pre-publish checklist

```bash
python tools/check-site.py      # must print RESULT: PASS
python tools/build-pages.py --check   # committed pages match the generator
```

`check-site.py` also fails if placeholder or example content ("example.com",
"TODO", "lorem ipsum") reaches a public page, if a `mailto:` link is published
while no e-mail is configured, if the `features` summary disagrees with the
configuration, or if a configured booking endpoint is blocked by the CSP.

Then:

1. Confirm the phone/WhatsApp number in `site.config.js` is correct.
2. Confirm the address and opening hours are unchanged.
3. Confirm no placeholder text remains in the pages:
   `grep -rn "example.com\|TODO\|Lorem" --include="*.html" .`
4. Commit and push to `main` — GitHub Pages rebuilds automatically.
5. Verify the live deployment:
   * <https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/>
   * `.../robots.txt`
   * `.../sitemap.xml`
6. Re-run the existing diagnostic agents:
   ```bash
   python master-aco-agent/main.py
   ```
7. Submit/refresh the sitemap in Google Search Console.

### 4.1 Browser test suite (optional, developer-only)

The site has **no runtime dependencies**. The tests under `tools/tests/` are
only needed when changing the code:

```bash
npm install jsdom puppeteer-core        # dev-only
python3 -m http.server 8765 --bind 127.0.0.1 &

node tools/tests/dom.test.js            # DOM behaviour (jsdom)
node tools/tests/scene3d.test.js        # WebGL engine against a mock context
node tools/tests/projection.test.js     # 3D projection maths
node tools/tests/visual.test.js         # real browser: reads the hero pixels
node tools/tests/scene-backend.test.js  # real browser: forces WebGL and checks
                                       # that the fallback works when needed
node tools/tests/browser.test.js        # real browser: layout and a11y
node tools/tests/production-audit.test.js # full production audit
node tools/tests/security.test.js       # CSP, no inline scripts, no storage
```

`visual.test.js` asserts that the 3D layer is really visible around the
portrait card, and `scene-backend.test.js` asserts that a device which cannot
rasterise WebGL ends up on the Canvas 2D fallback instead of an empty hero.

---

## 5. Security notes

* No secrets are stored in this repository. `bookingToken` (if ever used) must
  be injected at deploy time, never committed.
* `.gitignore` already excludes `.env`, `.env.*` (except `.env.example`),
  `__pycache__`, virtual environments and `node_modules`.
* The site sends no patient data anywhere unless the patient explicitly presses
  *Send* in WhatsApp, or a booking endpoint is configured.
* A strict CSP meta tag is applied to every page (`default-src 'self'`,
  `object-src 'none'`, `script-src 'self'`, `frame-src` limited to Google Maps).
