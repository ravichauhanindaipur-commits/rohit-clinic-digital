# Rohit Clinic Digital

Official website of **Rohit Health Care Center** — Market Indaipur, Ramnagar,
Ambedkar Nagar, Uttar Pradesh, India.

Dr. Ravi Chauhan · General Physician & Health Consultant · Open daily 9:00 AM – 8:00 PM

Live site: <https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/>

---

## What this project is

A **fully static, dependency-free** website (plain HTML + CSS + vanilla JS) served by
GitHub Pages. There is no build step, no bundler and no third-party runtime
dependency — the site is a folder of files that GitHub Pages serves directly.

| Property | Value |
| --- | --- |
| Framework | None (static HTML/CSS/JS) |
| Runtime dependencies | None |
| 3D | Shared scene core with a WebGL backend and a Canvas 2D fallback |
| Fonts | Self-hosted Manrope (variable) + Hind (latin + devanagari subsets) |
| Images | Local AVIF / WebP / JPG with `<picture>` + `srcset` |
| Hosting | GitHub Pages (project path `/rohit-clinic-digital/`) |
| Languages | हिन्दी (default) + English, switchable, both present in the DOM for crawlers |

---

## Project structure

```
.
├── index.html                  # Premium one-page homepage (all primary sections)
├── services/index.html         # Medical services catalogue (own FAQPage + breadcrumbs)
├── appointment/index.html      # Appointment request page
├── contact/index.html          # Contact, directions and map page
├── indaipur/index.html         # Local landing page for "general physician in Indaipur"
├── 404.html                    # Branded not-found page
├── robots.txt                  # Crawl policy + sitemap pointer
├── sitemap.xml                 # 5 URLs with lastmod/priority
├── site.webmanifest            # PWA manifest
├── google7bb1b72677312cbc.html # Google Search Console verification (unchanged)
├── doctor-patient-consultation.png  # Original clinic photo (kept for reference)
├── seo-audit-report.txt         # Copy of the latest SEO audit (generated, see below)
├── README-INSTALL.txt         # How to install and run the Master SEO + Master ACO agents
├── README-REPAIR-HI.txt       # हिंदी में तीनों एजेंट के सुधार का सार
├── SOURCE_VERIFICATION.txt    # What the delivered package was checked for
│
├── assets/
│   ├── css/main.css            # Design tokens + all components + responsive rules
│   ├── js/
│   │   ├── site.config.js      # ⭐ Single source of truth for clinic details
│   │   ├── app.js              # Nav, language, reveal, tilt, forms, 3D bootstrap
│   │   ├── scene-core.js       # Shared 3D model, camera, lighting, loop policy
│   │   ├── scene3d.js          # WebGL backend (one draw call for the helix)
│   │   └── scene2d.js          # Canvas 2D backend (universal fallback)
│   ├── fonts/                  # Self-hosted woff2 + fonts.css (unicode-range split)
│   └── img/                    # AVIF/WebP/JPG imagery, icons, OG cover
│
├── tools/
│   ├── _pagekit.py             # Shared header/footer/sprite template
│   ├── build-pages.py          # Regenerates the supporting pages
│   ├── check-site.py           # ⭐ Automated pre-deploy validation suite
│   └── tests/                  # Optional developer test harness (see below)
│       ├── dom.test.js         # Behaviour in jsdom: nav, language, forms
│       ├── scene3d.test.js     # WebGL engine against a mock context
│       ├── projection.test.js  # 3D projection maths
│       ├── visual.test.js      # Real browser: reads the hero pixels
│       ├── scene-backend.test.js # Forces WebGL, checks the 2D fallback
│       ├── browser.test.js     # 6 pages x 3 viewports in Chromium
│       ├── production-audit.test.js # Full production audit
│       └── security.test.js    # CSP, inline scripts, storage, HTTPS
│
├── seo-audit-agent/            # SEO audit sub-agent (diagnostic, writes its own report)
├── master-seo-agent/           # Master SEO runner (executes the sub-agent, verifies the report)
└── master-aco-agent/           # Joint SEO + ACO orchestrator (read-only, audits the live site)
```

---

## Commands

```bash
# Validate every published page (markup, SEO, JSON-LD, a11y, links, assets, JS syntax)
python tools/check-site.py

# Regenerate the supporting pages from tools/build-pages.py
python tools/build-pages.py

# Verify that the committed pages still match the generator
python tools/build-pages.py --check

# Optional developer test harness (needs npm, never shipped to visitors)
cd tools/tests && npm install
npm test            # DOM behaviour, 3D engine, projection maths
npm run test:visual # real-browser pixel verification of the 3D hero
npm run test:backend # forces WebGL and checks the Canvas 2D fallback
npm run test:browser # 6 pages x 3 viewports in Chromium
npm run test:audit  # full production audit
npm run test:security # CSP, inline scripts, storage, HTTPS

# Existing diagnostic agents (read-only; they audit the live deployment)
python -m pip install requests beautifulsoup4
python master-aco-agent/main.py
```

`tools/check-site.py` exits non-zero on any error and is the gate to run before
every push.

---

## Configuration

Everything clinic-specific lives in **`assets/js/site.config.js`**: name, doctor,
phone, WhatsApp number, address, opening hours, Maps query and the optional
booking endpoint. The phone and WhatsApp links on every page are generated from
that file at runtime, so a number change only needs one edit.

See **[CONFIGURATION.md](CONFIGURATION.md)** for the three placeholders that
still need real values — the **booking backend endpoint**, the **clinic e-mail
address** and the **exact Google Maps pin** — with the exact steps to complete
each one, plus the content-editing guide. All three are empty today: the site
publishes no e-mail link at all and says plainly that the map is an area
search rather than an exact pin.

---

## Appointment requests — how it works (and what it does not do)

The site is a static site with **no patient-data backend configured**. The
appointment form therefore:

1. Validates the input in the browser (name, 10-digit Indian mobile, non-past
   date, ≤ 500-character reason) and shows inline, bilingual error messages.
2. Runs a honeypot + timing check to reject obvious spam.
3. Builds a bilingual WhatsApp message and opens WhatsApp so the **patient**
   reviews and presses *Send*. **Nothing is transmitted automatically.**
4. Never claims a booking is confirmed. The status panel explicitly says the
   request is *prepared*, not *confirmed*, and points to WhatsApp/phone for the
   actual confirmation.

If `bookingEndpoint` is configured in `assets/js/site.config.js`, the form
instead POSTs JSON (name, phone, preferred date/time, reason, reference code)
to that endpoint — in that case patient details never travel inside a URL, and
the status only shows *Request received* after a real `2xx` response. The
reference code shown to the patient is generated client-side.

A "Copy details" button copies the request text so patients can paste it into
WhatsApp themselves — useful when they do not want personal data in a link.

---

## Accessibility

* Semantic landmarks (`header`, `nav`, `main`, `section`, `footer`), one `<h1>`
  per page, ordered heading levels.
* Skip link, visible focus rings, keyboard-operable drawer with focus trap and
  `Esc` handling.
* All form controls labelled; errors announced via `role="alert"` /
  `aria-live="polite"`; invalid fields marked `aria-invalid`.
* `prefers-reduced-motion` stops the 3D scene from animating and disables
  reveals, tilt and parallax. The hero still shows one composed frame of the
  scene, so the design is unchanged — only the motion is withheld.
* `prefers-contrast: more` increases border and muted-text contrast.
* All decorative SVG icons are `aria-hidden`; meaningful ones are labelled.

## Performance

* Self-hosted, subsetted, `font-display: swap` fonts with preload hints.
* AVIF → WebP → JPG image fallbacks, explicit dimensions (no layout shift),
  `loading="lazy"` below the fold, `fetchpriority="high"` on the hero.
* The 3D scene starts after the `load` event so it never competes with the
  critical rendering path. The whole helix is merged into a **single draw
  call**, the frame rate is capped at 30 fps (24 fps on low-power devices) and
  the device pixel ratio is capped at 1.25x (1.5x on the Canvas 2D fallback).
* Two interchangeable backends share one model, camera and lighting model
  (`assets/js/scene-core.js`): a WebGL renderer and a Canvas 2D renderer.
  `app.js` probes WebGL with a real pixel read-back and only uses it when the
  implementation actually renders — otherwise the Canvas 2D backend takes over,
  so a device with a broken or blocklisted WebGL driver still sees the 3D
  layer instead of an empty area.
* The scene is **self-limiting**: it measures the cost of its own draw calls and
  automatically drops to half resolution, then freezes on a single composed
  frame, if the device cannot keep up. Constrained devices get the composed
  frame without a running animation, and the scene replays on pointer or
  touch interaction. A CSS-only accent orb renders underneath the canvas at
  all times, so the hero never looks empty.
* No render-blocking third-party requests; no third-party JavaScript at all.
* A strict Content-Security-Policy meta tag is set on every page.

## Privacy

No analytics, no trackers, no cookies. The only third-party request the site
makes is the embedded Google Map, which is lazy-loaded. Patient details are
never logged by the site and are not placed in URLs unless the patient chooses
the WhatsApp hand-off.

## Diagnostic agents — the three documentation files

The repository root carries three plain-text notes that came with the
Master SEO + Master ACO package. They are documentation only; nothing on the
site depends on them.

| File | What it is |
| --- | --- |
| `README-INSTALL.txt` | How to install the dependencies and run the joint Master SEO + Master ACO check from the repository root. |
| `README-REPAIR-HI.txt` | The same delivery described in Hindi: which three agents are included and what was repaired in each. |
| `SOURCE_VERIFICATION.txt` | The checklist the delivered package was verified against, and the one limitation of that verification. |

The agents themselves live in `seo-audit-agent/`, `master-seo-agent/` and
`master-aco-agent/`. Each writes its own report next to itself, so
`seo-audit-agent/seo-audit-report.txt` is the current audit; the copy in the
repository root is a convenience duplicate of that same report.

---

© Rohit Clinic Digital — Rohit Health Care Center.
