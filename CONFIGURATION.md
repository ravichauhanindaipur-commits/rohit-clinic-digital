# Configuration & Content Guide — Rohit Clinic Digital

Everything that a clinic administrator may need to change lives in
**`assets/js/site.config.js`**. Edit that file, commit, and every page picks the
change up automatically (the phone, WhatsApp and Maps links are generated from
it at runtime).

---

## 1. Verified details (already filled in)

| Field | Value | Where it is used |
| --- | --- | --- |
| Clinic name | Rohit Health Care Center | Header, footer, structured data |
| Doctor | Dr. Ravi Chauhan | Header, doctor panel, structured data |
| Role | General Physician & Health Consultant | Doctor panel, structured data |
| Phone | +91 96212 16695 | Click-to-call buttons, structured data |
| WhatsApp | 919621216695 | Floating button, WhatsApp buttons |
| Address | Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh, India | Contact card, footer, structured data |
| Hours | 9:00 AM – 8:00 PM, every day | Top bar, contact card, structured data |

---

## 2. Placeholders that still need a real value

These are **not** invented — they are deliberately left empty or clearly marked so
no incorrect contact detail is ever published.

### 2.1 Booking backend endpoint (optional)

```js
// assets/js/site.config.js
bookingEndpoint: "",          // ← empty: the form uses the WhatsApp hand-off
bookingToken: "",             // ← optional bearer token for a hosted service
```

When `bookingEndpoint` is set, the appointment form POSTs JSON instead of
opening WhatsApp:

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

The endpoint must answer `2xx` for the request to be reported as *received*.
Anything else shows a neutral error and offers the WhatsApp/call fallback.

> **Content-Security-Policy note.** Every page currently ships
> `connect-src 'self'`. If you point `bookingEndpoint` at a different origin,
> add that origin to the `connect-src` directive in the `<meta http-equiv="Content-Security-Policy">`
> tag of `index.html` and in `tools/build-pages.py` (then run
> `python tools/build-pages.py`).

### 2.2 E-mail address (optional)

The clinic has no published e-mail address on the live site, so none was
invented. To add one, put it in `site.config.js` and render it with
`<a data-mail-link href="#">` (add the `data-mail-link` handler in
`assets/js/app.js` alongside `data-phone-link` / `data-wa-link`).

### 2.3 Exact clinic map pin

The map on the site is a **Google Maps search** for *Market Indaipur, Ramnagar,
Ambedkar Nagar* — it is clearly labelled as an area search, not an exact pin.
Once the clinic shares its exact Google Maps pin URL, replace
`maps.embedQuery` in `site.config.js` and update the `<iframe src="…">` on the
homepage, `contact/index.html` and `indaipur/index.html`.

---

## 3. Editing content

### 3.1 Text (Hindi + English)

Every visible string exists in **both** languages inside the HTML:

```html
<span data-t="hi">हिंदी वाला टेक्स्ट</span><span data-t="en">English text</span>
```

The language switch simply hides one of the two spans with CSS
(`html[data-lang="hi"] [data-t="en"] { display: none }`). Because both versions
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

Drop new imagery in `assets/img/` and generate AVIF + WebP + JPG variants, e.g.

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

---

## 4. Pre-publish checklist

```bash
python tools/check-site.py      # must print RESULT: PASS
```

Then:

1. Confirm the phone/WhatsApp number in `site.config.js` is correct.
2. Confirm the address and opening hours are unchanged.
3. Confirm no placeholder text ("TODO", "lorem", "example.com") remains in the
   pages: `grep -rn "example.com\|TODO\|Lorem" --include="*.html" .`
4. Commit and push to `main` — GitHub Pages rebuilds automatically.
5. Verify the live deployment:
   * <https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/>
   * `https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/robots.txt`
   * `https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital/sitemap.xml`
6. Re-run the existing diagnostic agents:
   ```bash
   python master-aco-agent/main.py
   ```
7. Submit/refresh the sitemap in Google Search Console.

---

## 5. Security notes

* No secrets are stored in this repository. `bookingToken` (if ever used) must
  be injected at deploy time, never committed.
* `.gitignore` already excludes `.env`, `.env.*` (except `.env.example`),
  `__pycache__` and virtual environments.
* The site sends no patient data anywhere unless the patient explicitly presses
  *Send* in WhatsApp, or a booking endpoint is configured.
* A strict CSP meta tag is applied to every page (`default-src 'self'`,
  `object-src 'none'`, `script-src 'self'`, `frame-src` limited to
  `https://maps.google.com`).
