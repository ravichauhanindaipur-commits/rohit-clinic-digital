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
| 3D | Custom zero-dependency WebGL renderer (`assets/js/scene3d.js`) |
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
├── doctor-patient-consultation.png  # Original clinic photo (kept, still referenced)
│
├── assets/
│   ├── css/main.css            # Design tokens + all components + responsive rules
│   ├── js/
│   │   ├── site.config.js      # ⭐ Single source of truth for clinic details
│   │   ├── app.js              # Nav, language, reveal, tilt, forms, 3D bootstrap
│   │   └── scene3d.js          # WebGL medical double-helix renderer
│   ├── fonts/                  # Self-hosted woff2 + fonts.css (unicode-range split)
│   └── img/                    # AVIF/WebP/JPG imagery, icons, OG cover
│
├── tools/
│   ├── _pagekit.py             # Shared header/footer/sprite template
│   ├── build-pages.py          # Regenerates the supporting pages
│   └── check-site.py           # ⭐ Automated pre-deploy validation suite
│
├── seo-audit-agent/            # Existing SEO audit sub-agent (unchanged workflow)
├── master-seo-agent/           # Existing master SEO runner
└── master-aco-agent/           # Existing joint SEO + ACO orchestrator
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
cd tools/tests && npm install && npm test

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

See **[CONFIGURATION.md](CONFIGURATION.md)** for the placeholders that still need
real values (backend booking endpoint, optional e-mail address) and for the
content-editing guide.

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
* `prefers-reduced-motion` disables the 3D scene, reveals, tilt and parallax.
* `prefers-contrast: more` increases border and muted-text contrast.
* All decorative SVG icons are `aria-hidden`; meaningful ones are labelled.

## Performance

* Self-hosted, subsetted, `font-display: swap` fonts with preload hints.
* AVIF → WebP → JPG image fallbacks, explicit dimensions (no layout shift),
  `loading="lazy"` below the fold, `fetchpriority="high"` on the hero.
* The 3D scene is loaded **only** when WebGL is available and motion is allowed,
  and it starts after the `load` event so it never competes with the critical
  rendering path. The whole helix is merged into a **single draw call**, the
  frame rate is capped at 30 fps (24 fps on low-power devices) and the device
  pixel ratio is capped at 1.25x.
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

---

© Rohit Clinic Digital — Rohit Health Care Center.
