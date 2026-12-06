#!/usr/bin/env python3
"""Shared layout helpers for the static pages of Rohit Clinic Digital.

Keeps the header, footer and icon sprite byte-identical across every page.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
CHECK_MODE = False
SITE = "https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital"

SPRITE = (ROOT / "assets" / "img" / "icon-sprite.svg").read_text(encoding="utf-8").strip()

NAV = [
    ("होम", "Home", "home"),
    ("हमारे बारे में", "About", "about"),
    ("सेवाएँ", "Services", "services"),
    ("डॉक्टर", "Doctor", "doctor"),
    ("अपॉइंटमेंट", "Appointment", "appointment"),
    ("FAQ", "FAQ", "faq"),
    ("संपर्क", "Contact", "contact"),
]

FOOTER_LINKS = [
    ("होम", "Home", "home"),
    ("हमारे बारे में", "About us", "about"),
    ("स्वास्थ्य सेवाएँ", "Medical services", "services"),
    ("डॉक्टर की जानकारी", "Doctor information", "doctor"),
    ("अपॉइंटमेंट", "Appointment", "appointment"),
    ("अक्सर पूछे जाने वाले सवाल", "FAQ", "faq"),
    ("संपर्क", "Contact", "contact"),
]


def bi(hi, en, cls=""):
    c = f' class="{cls}"' if cls else ""
    return f'<span{c} data-t="hi">{hi}</span><span{c} data-t="en">{en}</span>'


def header(prefix, home):
    nav = "".join(f'<a href="{home}#{i}">{bi(hi, en)}</a>' for hi, en, i in NAV)
    return f'''
  <a class="skip-link" href="#main"><span data-t="hi">मुख्य सामग्री पर जाएँ</span><span data-t="en">Skip to main content</span></a>

  {SPRITE}

  <div class="topbar">
    <div class="container topbar__inner">
      <div class="topbar__items">
        <span class="topbar__item"><svg aria-hidden="true"><use href="#i-pulse"></use></svg>{bi("सामान्य स्वास्थ्य परामर्श", "General health consultation")}</span>
        <span class="topbar__item topbar__item--optional"><svg aria-hidden="true"><use href="#i-pin"></use></svg>{bi("मार्केट इंदौईपुर, अम्बेडकर नगर", "Market Indaipur, Ambedkar Nagar")}</span>
        <span class="topbar__item"><svg aria-hidden="true"><use href="#i-clock"></use></svg>{bi("रोज़ाना 9:00 AM – 8:00 PM", "Daily 9:00 AM – 8:00 PM")}</span>
      </div>
      <div class="topbar__items">
        <a class="topbar__item" data-phone-link href="tel:+919621216695"><svg aria-hidden="true"><use href="#i-phone"></use></svg><span>+91 96212 16695</span></a>
        <span class="topbar__lang topbar__item"><svg aria-hidden="true"><use href="#i-translate"></use></svg>
          <button type="button" data-lang-btn="hi" aria-pressed="true" style="color:#7ed9cf;font:inherit;background:none;border:0;cursor:pointer;padding:0">हिंदी</button>
          <span aria-hidden="true">·</span>
          <button type="button" data-lang-btn="en" aria-pressed="false" style="color:#9cc7c0;font:inherit;background:none;border:0;cursor:pointer;padding:0">English</button>
        </span>
      </div>
    </div>
  </div>

  <header class="site-header" data-header>
    <div class="container nav">
      <a class="brand" href="{home}" >
        <span class="brand__mark"><svg aria-hidden="true"><use href="#i-cross"></use></svg></span>
        <span class="brand__text">
          <span class="brand__name">ROHIT HEALTH CARE CENTER</span>
          <span class="brand__sub">{bi("Dr. Ravi Chauhan · सामान्य चिकित्सक", "Dr. Ravi Chauhan · General Physician")}</span>
        </span>
      </a>

      <nav class="nav__links" aria-label="Main navigation">
        {nav}
      </nav>

      <div class="nav__actions">
        <div class="lang-switch" role="group" aria-label="Language / भाषा">
          <button type="button" data-lang-btn="hi" aria-pressed="true">हिंदी</button>
          <button type="button" data-lang-btn="en" aria-pressed="false">EN</button>
        </div>
        <a class="btn btn-primary btn-sm" data-phone-link href="tel:+919621216695">
          <svg aria-hidden="true"><use href="#i-phone"></use></svg>{bi("कॉल करें", "Call")}
        </a>
        <button class="nav__toggle" type="button" data-drawer-toggle aria-expanded="false" aria-controls="mobile-drawer" aria-label="Open menu">
          <svg aria-hidden="true"><use href="#i-menu"></use></svg>
        </button>
      </div>
    </div>
  </header>

  <div class="drawer" id="mobile-drawer" data-drawer aria-hidden="true" inert>
    <div class="drawer__top">
      <span class="brand">
        <span class="brand__mark"><svg aria-hidden="true"><use href="#i-cross"></use></svg></span>
        <span class="brand__text">
          <span class="brand__name" style="color:#fff">ROHIT HEALTH CARE CENTER</span>
          <span class="brand__sub" style="color:#9cc7c0">{bi("Dr. Ravi Chauhan", "Dr. Ravi Chauhan")}</span>
        </span>
      </span>
      <button class="drawer__close" type="button" data-drawer-close aria-label="Close menu">
        <svg aria-hidden="true"><use href="#i-close"></use></svg>
      </button>
    </div>
    <div class="drawer__body">
      <nav class="drawer__links" aria-label="Mobile navigation">
        <a href="{home}#home">{bi("होम", "Home")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#about">{bi("हमारे बारे में", "About Us")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#services">{bi("स्वास्थ्य सेवाएँ", "Medical Services")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#why">{bi("हम क्यों", "Why Choose Us")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#doctor">{bi("डॉक्टर की जानकारी", "Doctor &amp; Clinic Info")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#appointment">{bi("अपॉइंटमेंट", "Appointment")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#faq">{bi("अक्सर पूछे जाने वाले सवाल", "FAQ")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
        <a href="{home}#contact">{bi("संपर्क और नक्शा", "Contact &amp; Map")}<svg aria-hidden="true"><use href="#i-arrow-right"></use></svg></a>
      </nav>
    </div>
    <div class="drawer__foot">
      <a class="btn btn-wa" data-wa-link href="#">
        <svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>{bi("WhatsApp पर पूछताछ", "Chat on WhatsApp")}
      </a>
      <a class="btn btn-primary" data-phone-link href="tel:+919621216695">
        <svg aria-hidden="true"><use href="#i-phone"></use></svg>{bi("कॉल करें +91 96212 16695", "Call +91 96212 16695")}
      </a>
    </div>
  </div>
'''


def footer(prefix, home):
    links = "".join(f'<a href="{home}#{i}">{bi(hi, en)}</a>' for hi, en, i in FOOTER_LINKS)
    return f'''
  <footer class="site-footer">
    <div class="container">
      <div class="footer__grid">
        <div class="footer__brand">
          <span class="brand" style="margin-bottom:1rem">
            <span class="brand__mark"><svg aria-hidden="true"><use href="#i-cross"></use></svg></span>
            <span class="brand__text">
              <span class="brand__name">ROHIT HEALTH CARE CENTER</span>
              <span class="brand__sub">{bi("रोहित क्लिनिक डिजिटल", "Rohit Clinic Digital")}</span>
            </span>
          </span>
          <p style="font-size:.94rem;max-width:34ch">{bi("मार्केट इंदौईपुर, रामनगर, अम्बेडकर नगर, उत्तर प्रदेश में सामान्य चिकित्सा और स्वास्थ्य परामर्श क्लिनिक।", "A general physician and health consultation clinic at Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh.")}</p>
        </div>

        <nav aria-label="Footer quick links">
          <h2>{bi("त्वरित नेविगेशन", "Quick navigation")}</h2>
          <div class="footer__links">{links}</div>
        </nav>

        <div>
          <h2>{bi("सेवाएँ", "Services")}</h2>
          <div class="footer__links">
            <a href="{home}#services">{bi("सामान्य परामर्श", "General consultation")}</a>
            <a href="{home}#services">{bi("बुखार और सामान्य बीमारी", "Fever &amp; common illness")}</a>
            <a href="{home}#services">{bi("सर्दी और खाँसी", "Cold &amp; cough")}</a>
            <a href="{home}#services">{bi("परिवार का स्वास्थ्य", "Family health")}</a>
            <a href="{home}#services">{bi("स्वास्थ्य मार्गदर्शन", "Health guidance")}</a>
            <a href="{home}#services">{bi("निवारक स्वास्थ्य सेवा", "Preventive care")}</a>
          </div>
        </div>

        <div>
          <h2>{bi("संपर्क", "Contact")}</h2>
          <ul class="footer__contact">
            <li><svg aria-hidden="true"><use href="#i-pin"></use></svg><span>{bi("मार्केट इंदौईपुर, रामनगर, अम्बेडकर नगर, उत्तर प्रदेश, भारत", "Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh, India")}</span></li>
            <li><svg aria-hidden="true"><use href="#i-phone"></use></svg><a data-phone-link href="tel:+919621216695">+91 96212 16695</a></li>
            <li><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg><a data-wa-link href="#">{bi("WhatsApp पर संदेश भेजें", "Send a WhatsApp message")}</a></li>
            <li><svg aria-hidden="true"><use href="#i-clock"></use></svg><span>{bi("रोज़ाना 9:00 AM – 8:00 PM", "Daily 9:00 AM – 8:00 PM")}</span></li>
          </ul>
        </div>
      </div>

      <div class="footer__bottom">
        <p style="margin:0">© <span id="year">2026</span> Rohit Clinic Digital. {bi("सर्वाधिकार सुरक्षित।", "All rights reserved.")}</p>
        <div class="footer__legal">
          <a href="{home}#faq">{bi("स्वास्थ्य सूचना", "Health notice")}</a>
          <a href="{home}#contact">{bi("नक्शा", "Map")}</a>
          <a data-maps-link href="https://www.google.com/maps/search/?api=1&amp;query=Rohit%20Health%20Care%20Center%20Market%20Indaipur%20Ramnagar%20Ambedkar%20Nagar%20Uttar%20Pradesh" target="_blank" rel="noopener noreferrer">{bi("दिशा-निर्देश", "Directions")}</a>
        </div>
      </div>
    </div>
  </footer>

  <div class="floating" aria-label="Quick contact">
    <a class="float-btn float-btn--wa" data-wa-link href="#" aria-label="WhatsApp" title="WhatsApp">
      <svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>
      <span class="float-btn__label">WhatsApp</span>
    </a>
    <a class="float-btn float-btn--call" data-phone-link href="tel:+919621216695" aria-label="Call the clinic" title="Call">
      <svg aria-hidden="true"><use href="#i-phone"></use></svg>
      <span class="float-btn__label">{bi("कॉल करें", "Call clinic")}</span>
    </a>
  </div>

  <div class="mobile-bar">
    <a class="btn btn-primary btn-sm" data-phone-link href="tel:+919621216695"><svg aria-hidden="true"><use href="#i-phone"></use></svg>{bi("कॉल करें", "Call")}</a>
    <a class="btn btn-wa btn-sm" data-wa-link href="#"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>WhatsApp ↗</a>
  </div>

  <script src="{prefix}assets/js/site.config.js" defer></script>
  <script src="{prefix}assets/js/app.js" defer></script>
'''


def page(*, path, prefix, title, description, canonical, og_image, jsonld, body,
         extra_head="", robots="index,follow,max-image-preview:large"):
    home = "../index.html" if prefix else "index.html"
    html = f'''<!DOCTYPE html>
<html lang="hi" data-lang="hi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#053f3c">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'; object-src 'none'; img-src 'self' data: https://maps.google.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; frame-src https://maps.google.com https://www.google.com; connect-src 'self'; form-action 'self'; upgrade-insecure-requests">
<meta name="color-scheme" content="light">
<meta name="robots" content="{robots}">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{canonical}">

<meta property="og:type" content="website">
<meta property="og:site_name" content="Rohit Health Care Center">
<meta property="og:locale" content="hi_IN">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{og_image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{og_image}">
<meta name="twitter:image:alt" content="Rohit Health Care Center, Market Indaipur">

<link rel="icon" href="{prefix}assets/img/favicon.svg" type="image/svg+xml">
<link rel="alternate icon" href="{prefix}assets/img/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="{prefix}assets/img/apple-touch-icon.png">
<link rel="manifest" href="{prefix}site.webmanifest">
<link rel="preload" href="{prefix}assets/fonts/hind-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{prefix}assets/fonts/manrope-var-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{prefix}assets/fonts/hind-400-devanagari.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{prefix}assets/fonts/fonts.css">
<link rel="stylesheet" href="{prefix}assets/css/main.css">
{extra_head}
<script type="application/ld+json">
{jsonld}
</script>
</head>
<body>
  <div data-scroll-sentinel aria-hidden="true" style="position:absolute;top:0;left:0;width:1px;height:1px"></div>
{header(prefix, home)}
<main id="main">
{body}
</main>
{footer(prefix, home)}
</body>
</html>
'''
    target = ROOT / path
    if CHECK_MODE:
        existing = target.read_text(encoding="utf-8") if target.is_file() else ""
        if existing != html:
            print(f"OUT OF DATE: {path}")
            return False
        print(f"up to date: {path}")
        return True
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8")
    print("wrote", path)
    return True


def breadcrumb(prefix, crumbs):
    items = []
    for label, href in crumbs:
        if href:
            items.append(f'<li><a href="{href}">{label}</a></li>')
        else:
            items.append(f'<li><span aria-current="page">{label}</span></li>')
    return f'''
  <div class="container breadcrumb">
    <nav aria-label="Breadcrumb"><ol>{"".join(items)}</ol></nav>
  </div>
'''


def crumb_jsonld(items):
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name, "item": url}
            for i, (name, url) in enumerate(items)
        ],
    }


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2)
