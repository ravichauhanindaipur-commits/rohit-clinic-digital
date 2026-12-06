#!/usr/bin/env python3
"""Content definitions for the supporting static pages.

Run from the project root:  python tools/build-pages.py
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import _pagekit  # noqa: E402
from _pagekit import ROOT, SITE, breadcrumb, crumb_jsonld, dump, page  # noqa: E402

OG = SITE + "/assets/img/og-cover.jpg"
HOME = SITE + "/"


def url(path):
    return SITE + "/" + path


# ---------------------------------------------------------------- services
SERVICES = [
    (
        "i-stethoscope",
        "सामान्य परामर्श",
        "General Consultation",
        "रोज़मर्रा की स्वास्थ्य समस्याओं, दिनचर्या और आराम से जुड़े सवालों पर चर्चा के लिए संपर्क करें।",
        "Everyday health problems, routine questions and lifestyle concerns.",
        ["सामान्य तकलीफ़ों पर चर्चा", "दिनचर्या से जुड़े सवाल", "आगे की जाँच की ज़रूरत पर मार्गदर्शन"],
        ["Discussing common complaints", "Questions about daily routine", "Guidance on what to investigate next"],
    ),
    (
        "i-thermometer",
        "बुखार और सामान्य बीमारी",
        "Fever &amp; Common Illness",
        "बुखार, बदन दर्द या कमजोरी होने पर सलाह लें। तेज़ बुखार या बिगड़ते लक्षणों को नज़रअंदाज़ न करें।",
        "Ask for advice when you have fever, body ache or weakness. Do not ignore a high fever or worsening symptoms.",
        ["बुखार की अवधि और तीव्रता बताएँ", "साथ में और लक्षण बताएँ", "तेज़ बुखार में तुरंत चिकित्सा लें"],
        ["Tell us the duration and severity of the fever", "Mention any other symptoms", "Seek urgent care for a high fever"],
    ),
    (
        "i-lungs",
        "सर्दी, खाँसी और गले की परेशानी",
        "Cold &amp; Cough",
        "सर्दी, खाँसी या गले में तकलीफ़ हो तो अपनी स्थिति बताकर परामर्श के लिए संपर्क करें।",
        "If you have a cold, cough or throat trouble, describe your condition so the clinic can advise you.",
        ["खाँसी की अवधि बताएँ", "गले या साँस से जुड़ी शिकायत बताएँ", "साँस लेने में कठिनाई हो तो तुरंत मदद लें"],
        ["Tell us how long the cough has lasted", "Mention throat or breathing complaints", "Get urgent help if breathing is difficult"],
    ),
    (
        "i-users",
        "परिवार का स्वास्थ्य",
        "Family Health",
        "परिवार के सदस्यों की सामान्य सेहत संबंधी सवालों पर परामर्श और नियमित जाँच की ज़रूरत पर संपर्क करें।",
        "Ask about general family health concerns and when a routine check-up may be needed.",
        ["बच्चों और बड़ों के सामान्य सवाल", "नियमित जाँच की आवश्यकता", "घर की सामान्य सेहत से जुड़ी सलाह"],
        ["General questions for children and elders", "When a routine check-up is needed", "Everyday family health advice"],
    ),
    (
        "i-book",
        "स्वास्थ्य मार्गदर्शन",
        "Health Guidance",
        "सामान्य स्वास्थ्य जानकारी, दिनचर्या और आगे की जाँच की ज़रूरत पर मार्गदर्शन के लिए संपर्क करें।",
        "Reach out for general health information, routine advice and guidance on what to investigate next.",
        ["सामान्य जानकारी", "आदतों पर सलाह", "कब डॉक्टर से मिलना चाहिए"],
        ["General health information", "Advice on everyday habits", "When to see a doctor in person"],
    ),
    (
        "i-stomach",
        "पेट की समस्याएँ",
        "Stomach Problems",
        "पेट दर्द, अपच या जी मचलने जैसी सामान्य शिकायतों पर सलाह लेने के लिए संपर्क करें।",
        "Contact the clinic for advice on common complaints such as stomach pain, indigestion or acidity.",
        ["दर्द की जगह और समय बताएँ", "खाने से जुड़ी आदतें बताएँ", "लगातार लक्षण हो तो जाँच कराएँ"],
        ["Describe where the pain is and when it happens", "Mention eating habits", "Get a check-up if symptoms persist"],
    ),
    (
        "i-body-pain",
        "शरीर में दर्द",
        "Body Pain",
        "कमर, जोड़ों या गर्दन के दर्द जैसी शिकायतों पर सामान्य सलाह के लिए संपर्क करें।",
        "Get in touch for general guidance on complaints such as back, joint or neck pain.",
        ["दर्द की जगह और अवधि बताएँ", "चलने-फिरने में असुविधा बताएँ", "तेज़ दर्द या सुर्खियाँ बदलाव पर तुरंत मदद लें"],
        ["Describe the area and duration of pain", "Mention difficulty moving", "Get urgent help for severe pain or sudden changes"],
    ),
    (
        "i-shield-check",
        "निवारक स्वास्थ्य सेवा",
        "Preventive Care",
        "नियमित जाँच और स्वस्थ जीवनशैली बनाए रखने से जुड़ी जानकारी के लिए संपर्क करें।",
        "Contact us for information on routine check-ups and staying healthy through everyday habits.",
        ["नियमित जाँच की जानकारी", "स्वस्थ दिनचर्या पर सामान्य सलाह", "समय पर फॉलो-अप"],
        ["Information on routine check-ups", "General advice on healthy routines", "Timely follow-up"],
    ),
]


def services_body():
    cards = []
    for icon, hi, en, hi_p, en_p, hi_l, en_l in SERVICES:
        lis = "".join(
            f'<li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span>'
            f'<span data-t="hi">{a}</span><span data-t="en">{b}</span></li>'
            for a, b in zip(hi_l, en_l)
        )
        cards.append(
            f'''      <article class="card" data-reveal>
        <div class="card__body">
          <span class="card__icon"><svg aria-hidden="true"><use href="#{icon}"></use></svg></span>
          <h2 style="margin-top:1rem;font-size:1.2rem"><span data-t="hi">{hi}</span><span data-t="en">{en}</span></h2>
          <p><span data-t="hi">{hi_p}</span><span data-t="en">{en_p}</span></p>
          <ul class="checklist" style="margin:1.1rem 0 0">{lis}</ul>
        </div>
      </article>'''
        )
    return "\n".join(cards)


faq = [
    (
        "क्या हर सेवा हर दिन उपलब्ध है?",
        "Are all services available every day?",
        "क्लिनिक रोज़ाना 9:00 बजे से 8:00 बजे तक खुला है। किसी विशेष जाँच या सुविधा की उपलब्धता के लिए कृपया पहले फोन कर लें।",
        "The clinic is open daily from 9:00 AM to 8:00 PM. Please call ahead to confirm availability of any specific test or facility.",
    ),
    (
        "क्या मुझे अपॉइंटमेंट लेना ज़रूरी है?",
        "Do I need an appointment?",
        "अपॉइंटमेंट लेना सुझाव दिया जाता है ताकि आपको इंतज़ार न करना पड़े, पर यह अनिवार्य नहीं है — आप सीधे आकर पूछताछ भी कर सकते हैं।",
        "An appointment is recommended so you do not have to wait, but it is not compulsory — you may also walk in and ask for guidance.",
    ),
    (
        "क्या वेबसाइट से दवा या इलाज मिलता है?",
        "Can I get medicines or treatment from the website?",
        "नहीं। दवा या उपचार का निर्णय व्यक्तिगत जाँच और चिकित्सकीय सलाह के आधार पर होना चाहिए।",
        "No. Decisions about medicines or treatment should follow a personal examination and medical advice.",
    ),
    (
        "आपात स्थिति में क्या करूँ?",
        "What should I do in an emergency?",
        "साँस लेने में कठिनाई, बेहोशी, सीने में तेज़ दर्द या गंभीर एलर्जी में तुरंत नज़दीकी अस्पताल या आपातकालीन सेवा से मदद लें।",
        "For breathing difficulty, unconsciousness, severe chest pain or a serious allergic reaction, contact the nearest hospital or emergency service immediately.",
    ),
]


def faq_block(items):
    out = []
    for i, (q_hi, q_en, a_hi, a_en) in enumerate(items):
        out.append(
            f'''      <details class="faq-item"{" open" if i == 0 else ""}>
        <summary><span data-t="hi">{q_hi}</span><span data-t="en">{q_en}</span></summary>
        <div class="faq-item__body"><span data-t="hi">{a_hi}</span><span data-t="en">{a_en}</span></div>
      </details>'''
        )
    return "\n".join(out)


def faq_jsonld(items):
    return {
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q_en.replace("&amp;", "&"),
                "acceptedAnswer": {"@type": "Answer", "text": a_en},
            }
            for _, q_en, _, a_en in items
        ],
    }


# ------------------------------------------------------------------ pages
def build_services():
    body = f'''
{breadcrumb("../", [("Home", url("")), ("Services", None)])}
  <section class="section">
    <div class="container">
      <div class="section-head" data-reveal>
        <span class="kicker"><span data-t="hi">स्वास्थ्य जानकारी</span><span data-t="en">Health information</span></span>
        <h1><span data-t="hi">स्वास्थ्य सेवाएँ</span><span data-t="en">Medical Services</span></h1>
        <p class="lead"><span data-t="hi">रोहित हेल्थ केयर सेंटर, मार्केट इंदौईपुर में सामान्य चिकित्सा और स्वास्थ्य परामर्श की सेवाएँ। नीचे दी गई सूची उन विषयों को दर्शाती है जिन पर क्लिनिक परामर्श देता है।</span><span data-t="en">General physician and health consultation services at Rohit Health Care Center, Market Indaipur. The list below covers the areas the clinic consults on.</span></p>
      </div>

      <div class="grid grid--2">
{services_body()}
      </div>

      <div class="disclaimer">
        <svg aria-hidden="true"><use href="#i-info"></use></svg>
        <span><span data-t="hi">ये सामान्य जानकारी वाले विषय हैं, किसी विशेष उपचार, जाँच, सुविधा या परिणाम की गारंटी नहीं। उपलब्ध सेवाओं की पुष्टि के लिए क्लिनिक से फोन पर बात करें।</span><span data-t="en">These are general information topics — they are not a promise of any specific treatment, test, facility or result. Please confirm what is actually available by calling the clinic.</span></span>
      </div>

      <div class="btn-row" style="justify-content:center;margin-top:2rem">
        <a class="btn btn-primary btn-lg" href="../index.html#appointment"><svg aria-hidden="true"><use href="#i-calendar"></use></svg><span data-t="hi">अपॉइंटमेंट अनुरोध करें</span><span data-t="en">Request an appointment</span></a>
        <a class="btn btn-wa btn-lg" data-wa-link href="#"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg><span data-t="hi">WhatsApp पर पूछताछ</span><span data-t="en">Ask on WhatsApp</span></a>
      </div>
    </div>
  </section>

  <section class="section section--tint">
    <div class="container">
      <div class="section-head" data-reveal>
        <span class="kicker"><span data-t="hi">अक्सर पूछे जाने वाले सवाल</span><span data-t="en">Frequently asked questions</span></span>
        <h2><span data-t="hi">सेवाओं से जुड़े सवाल</span><span data-t="en">Questions about the services</span></h2>
      </div>
      <div class="faq-list">
{faq_block(faq)}
      </div>
    </div>
  </section>
'''
    jsonld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "MedicalClinic",
                "@id": SITE + "/#clinic",
                "name": "Rohit Health Care Center",
                "url": url(""),
                "telephone": "+91-96212-16695",
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "Indaipur Market",
                    "addressLocality": "Ramnagar",
                    "addressRegion": "Uttar Pradesh",
                    "addressCountry": "IN",
                },
                "openingHoursSpecification": [{
                    "@type": "OpeningHoursSpecification",
                    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                    "opens": "09:00",
                    "closes": "20:00",
                }],
                "availableService": [{"@type": "Service", "name": s[2].replace("&amp;", "&")} for s in SERVICES],
            },
            crumb_jsonld([
                ("Home", url("")),
                ("Services", url("services/")),
            ]),
            {
                "@type": "FAQPage",
                "mainEntity": faq_jsonld(faq)["mainEntity"],
            },
        ],
    }
    return page(
        path="services/index.html",
        prefix="../",
        title="Medical Services | General Physician in Indaipur — Rohit Health Care Center",
        description="General consultation, fever, cold and cough, family health, stomach problems, body pain and preventive care at Rohit Health Care Center, Indaipur.",
        canonical=url("services/"),
        og_image=OG,
        jsonld=dump(jsonld),
        body=body,
    )


APPOINTMENT_FORM = '''
        <form class="form-grid" id="appointment-form" data-appointment-form novalidate>
          <div class="field" data-field="patientName">
            <label for="patientName"><span data-t="hi">आपका नाम</span><span data-t="en">Your name</span> <span class="req" aria-hidden="true">*</span></label>
            <input id="patientName" name="patientName" type="text" autocomplete="name" required maxlength="80"
                   placeholder="पूरा नाम" data-ph-hi="पूरा नाम" data-ph-en="Full name" aria-describedby="err-patientName">
            <span class="field__error" id="err-patientName" data-error role="alert"></span>
          </div>

          <div class="field" data-field="patientPhone">
            <label for="patientPhone"><span data-t="hi">मोबाइल नंबर</span><span data-t="en">Mobile number</span> <span class="req" aria-hidden="true">*</span></label>
            <input id="patientPhone" name="patientPhone" type="tel" autocomplete="tel" inputmode="numeric" required maxlength="15"
                   placeholder="10 अंकों का नंबर" data-ph-hi="10 अंकों का नंबर" data-ph-en="10-digit mobile number" aria-describedby="err-patientPhone">
            <span class="field__error" id="err-patientPhone" data-error role="alert"></span>
          </div>

          <div class="field" data-field="visitDate">
            <label for="visitDate"><span data-t="hi">पसंदीदा तारीख</span><span data-t="en">Preferred date</span></label>
            <input id="visitDate" name="visitDate" type="date" aria-describedby="err-visitDate">
            <span class="field__error" id="err-visitDate" data-error role="alert"></span>
          </div>

          <div class="field" data-field="visitTime">
            <label for="visitTime"><span data-t="hi">पसंदीदा समय</span><span data-t="en">Preferred time</span></label>
            <select id="visitTime" name="visitTime">
              <option value="">समय चुनें · Select a time</option>
              <option value="सुबह 9–11 बजे">सुबह 9–11 बजे · 9 AM – 11 AM</option>
              <option value="सुबह 11–दोपहर 2 बजे">सुबह 11 – दोपहर 2 बजे · 11 AM – 2 PM</option>
              <option value="दोपहर 2–शाम 5 बजे">दोपहर 2 – शाम 5 बजे · 2 PM – 5 PM</option>
              <option value="शाम 5–रात 8 बजे">शाम 5 – रात 8 बजे · 5 PM – 8 PM</option>
            </select>
          </div>

          <div class="field field--full" data-field="reason">
            <label for="reason"><span data-t="hi">पूछताछ का संक्षिप्त कारण (वैकल्पिक)</span><span data-t="en">Brief reason for visit (optional)</span></label>
            <textarea id="reason" name="reason" maxlength="500" aria-describedby="err-reason"
                      placeholder="सिर्फ़ संक्षिप्त जानकारी लिखें; संवेदनशील मेडिकल रिपोर्ट यहाँ न भेजें।"
                      data-ph-hi="सिर्फ़ संक्षिप्त जानकारी लिखें; संवेदनशील मेडिकल रिपोर्ट यहाँ न भेजें।"
                      data-ph-en="Keep it brief — do not include sensitive medical reports."></textarea>
            <span class="field__error" id="err-reason" data-error role="alert"></span>
          </div>

          <div class="hp-field" aria-hidden="true">
            <label for="website">Website</label>
            <input id="website" name="website" type="text" tabindex="-1" autocomplete="off">
          </div>

          <div class="field--full form-actions">
            <button class="btn btn-primary btn-lg" type="submit">
              <svg aria-hidden="true"><use href="#i-whatsapp"></use></svg><span data-t="hi">WhatsApp पर अनुरोध भेजें</span><span data-t="en">Send request on WhatsApp</span>
            </button>
            <button class="btn btn-ghost" type="button" data-copy-details>
              <svg aria-hidden="true"><use href="#i-copy"></use></svg><span data-t="hi">कॉपी करें</span><span data-t="en">Copy details</span>
            </button>
          </div>

          <div class="field--full">
            <p class="form-note">
              <svg aria-hidden="true"><use href="#i-info"></use></svg>
              <span><span data-t="hi">यह ऑनलाइन बुकिंग की पुष्टि नहीं है। समय की पुष्टि के लिए क्लिनिक से बात करें।</span><span data-t="en">This is not a confirmed online booking. Speak to the clinic to confirm your time.</span></span>
            </p>
            <div class="form-status" data-form-status role="status" aria-live="polite">
              <svg data-status-icon aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
              <span><strong data-status-title></strong><span data-status-body></span></span>
            </div>
          </div>
        </form>
'''


def build_appointment():
    body = f'''
{breadcrumb("../", [("Home", url("")), ("Appointment", None)])}
  <section class="section section--deep">
    <div class="container appointment__grid">
      <div class="appointment__aside" data-reveal>
        <span class="kicker"><span data-t="hi">अपॉइंटमेंट अनुरोध</span><span data-t="en">Appointment request</span></span>
        <h1><span data-t="hi">अपनी सुविधा से संपर्क करें</span><span data-t="en">Get in touch the way that suits you</span></h1>
        <p><span data-t="hi">नीचे विवरण भरने पर WhatsApp में संदेश तैयार होगा। संदेश भेजने से पहले आप उसे देख और बदल सकते हैं। यह फॉर्म अपने-आप क्लिनिक को कोई डेटा नहीं भेजता।</span><span data-t="en">Fill in your details below and a WhatsApp message is prepared for you. You can review and edit it before sending. This form does not transmit anything to the clinic on its own.</span></p>
        <ol class="steps">
          <li><span data-t="hi">अपना नाम, मोबाइल नंबर और पसंदीदा समय भरें।</span><span data-t="en">Enter your name, mobile number and preferred time.</span></li>
          <li><span data-t="hi">संदेश WhatsApp में खुलेगा — उसे जाँचकर Send दबाएँ।</span><span data-t="en">WhatsApp opens with the message — review it and press Send.</span></li>
          <li><span data-t="hi">क्लिनिक WhatsApp या फोन पर समय की पुष्टि करेगी।</span><span data-t="en">The clinic confirms your slot by WhatsApp or phone.</span></li>
        </ol>
        <p class="form-note" style="color:rgba(233,255,250,.78)">
          <svg aria-hidden="true"><use href="#i-lock"></use></svg>
          <span><span data-t="hi">गोपनीयता: संवेदनशील मेडिकल रिपोर्ट या ID/पासपोर्ट जैसी जानकारी संदेश में न भेजें। “कॉपी करें” विकल्प का उपयोग करके आप संदेश स्वयं भी भेज सकते हैं।</span><span data-t="en">Privacy: please do not include sensitive medical reports or ID/passport details in your message. You can use the “Copy details” option and send the message yourself instead.</span></span>
        </p>
      </div>

      <div class="form-card" data-reveal>
        <h2 style="font-size:1.45rem"><span data-t="hi">अपॉइंटमेंट / पूछताछ</span><span data-t="en">Appointment / enquiry</span></h2>
        <p class="lead" style="font-size:.95rem"><span data-t="hi">कृपया आवश्यक जानकारी भरें।</span><span data-t="en">Please fill in the required details.</span></p>
{APPOINTMENT_FORM}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head" data-reveal>
        <span class="kicker"><span data-t="hi">तैयारी</span><span data-t="en">Before you visit</span></span>
        <h2><span data-t="hi">आने से पहले क्या तैयार रखें</span><span data-t="en">How to prepare for your visit</span></h2>
      </div>
      <div class="grid grid--3">
        <article class="card" data-reveal><div class="card__body">
          <span class="card__icon"><svg aria-hidden="true"><use href="#i-phone"></use></svg></span>
          <h3 style="margin-top:1rem"><span data-t="hi">पहले फोन कर लें</span><span data-t="en">Call ahead</span></h3>
          <p><span data-t="hi">उपलब्धता और छुट्टी की पुष्टि के लिए +91 96212 16695 पर कॉल करें।</span><span data-t="en">Call +91 96212 16695 to confirm availability and any closure before travelling.</span></p>
        </div></article>
        <article class="card" data-reveal><div class="card__body">
          <span class="card__icon card__icon--mint"><svg aria-hidden="true"><use href="#i-file"></use></svg></span>
          <h3 style="margin-top:1rem"><span data-t="hi">पुरानी रिपोर्ट साथ रखें</span><span data-t="en">Bring previous reports</span></h3>
          <p><span data-t="hi">पहले की जाँच रिपोर्ट या दवाओं की सूची साथ रखने से सलाह बेहतर हो पाती है।</span><span data-t="en">Keep any earlier test reports or a list of current medicines handy — it makes the consultation more useful.</span></p>
        </div></article>
        <article class="card" data-reveal><div class="card__body">
          <span class="card__icon card__icon--gold"><svg aria-hidden="true"><use href="#i-info"></use></svg></span>
          <h3 style="margin-top:1rem"><span data-t="hi">लक्षण संक्षेप में बताएँ</span><span data-t="en">Describe symptoms briefly</span></h3>
          <p><span data-t="hi">अपने लक्षणों की अवधि और गंभीरता का संक्षिप्त विवरण दें, ताकि सलाह सटीक हो।</span><span data-t="en">Give a short description of your symptoms, how long they have lasted and how severe they are.</span></p>
        </div></article>
      </div>

      <div class="grid grid--2" style="margin-top:1.2rem">
        <article class="card" data-reveal><div class="card__body">
          <h3><span data-t="hi">अपॉइंटमेंट की स्थिति</span><span data-t="en">What the request status means</span></h3>
          <ul class="checklist" style="margin-bottom:0">
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi"><strong>संदेश तैयार</strong> — फॉर्म ने WhatsApp संदेश बनाया है, वह अभी भेजा नहीं गया।</span><span data-t="en"><strong>Message prepared</strong> — the form built a WhatsApp message; it has not been sent yet.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi"><strong>भेजा गया</strong> — आपने WhatsApp में Send दबाया, अब क्लिनिक के पास अनुरोध है।</span><span data-t="en"><strong>Sent</strong> — you pressed Send in WhatsApp, so the clinic now has your request.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi"><strong>पुष्टि</strong> — समय की पुष्टि केवल क्लिनिक के WhatsApp या फोन कॉल से होती है।</span><span data-t="en"><strong>Confirmed</strong> — the time is confirmed only by the clinic over WhatsApp or a phone call.</span></li>
          </ul>
        </div></article>
        <article class="card" data-reveal><div class="card__body">
          <h3><span data-t="hi">तुरंत संपर्क चाहिए?</span><span data-t="en">Need to reach us right now?</span></h3>
          <p><span data-t="hi">फॉर्म भरने की ज़रूरत नहीं — सीधे कॉल करें या WhatsApp संदेश भेजें।</span><span data-t="en">No form needed — just call or send a WhatsApp message.</span></p>
          <div class="btn-row" style="margin-top:1rem">
            <a class="btn btn-primary" data-phone-link href="tel:+919621216695"><svg aria-hidden="true"><use href="#i-phone"></use></svg>+91 96212 16695</a>
            <a class="btn btn-wa" data-wa-link href="#"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>WhatsApp</a>
          </div>
        </div></article>
      </div>
    </div>
  </section>
'''
    jsonld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebPage",
                "@id": url("appointment/") + "#webpage",
                "url": url("appointment/"),
                "name": "Appointment request — Rohit Health Care Center",
                "isPartOf": {"@id": SITE + "/#website"},
                "about": {"@id": SITE + "/#clinic"},
                "inLanguage": ["hi-IN", "en-US"],
            },
            {
                "@type": "MedicalClinic",
                "@id": SITE + "/#clinic",
                "name": "Rohit Health Care Center",
                "url": url(""),
                "telephone": "+91-96212-16695",
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "Indaipur Market",
                    "addressLocality": "Ramnagar",
                    "addressRegion": "Uttar Pradesh",
                    "addressCountry": "IN",
                },
                "openingHoursSpecification": [{
                    "@type": "OpeningHoursSpecification",
                    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                    "opens": "09:00",
                    "closes": "20:00",
                }],
            },
            crumb_jsonld([
                ("Home", url("")),
                ("Appointment", url("appointment/")),
            ]),
        ],
    }
    return page(
        path="appointment/index.html",
        prefix="../",
        title="Book an Appointment | Rohit Health Care Center, Market Indaipur",
        description="Request an appointment at Rohit Health Care Center, Market Indaipur. Call +91 96212 16695 or WhatsApp us. Confirmations daily 9 AM - 8 PM.",
        canonical=url("appointment/"),
        og_image=OG,
        jsonld=dump(jsonld),
        body=body,
    )


CONTACT_CARD = '''
          <div class="contact-card" data-reveal>
            <div class="contact-row">
              <span class="contact-row__icon"><svg aria-hidden="true"><use href="#i-pin"></use></svg></span>
              <div>
                <strong><span data-t="hi">क्लिनिक का पता</span><span data-t="en">Clinic address</span></strong>
                <span><span data-t="hi">मार्केट इंदौईपुर, रामनगर, अम्बेडकर नगर, उत्तर प्रदेश, भारत</span><span data-t="en">Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh, India</span></span><br>
                <a data-maps-link style="color:var(--teal-700);font-weight:600" href="https://www.google.com/maps/search/?api=1&amp;query=Rohit%20Health%20Care%20Center%20Market%20Indaipur%20Ramnagar%20Ambedkar%20Nagar%20Uttar%20Pradesh" target="_blank" rel="noopener noreferrer"><span data-t="hi">Google Maps में खोलें</span><span data-t="en">Open in Google Maps</span> ↗</a>
              </div>
            </div>
            <div class="contact-row">
              <span class="contact-row__icon"><svg aria-hidden="true"><use href="#i-phone"></use></svg></span>
              <div>
                <strong><span data-t="hi">फोन</span><span data-t="en">Phone</span></strong>
                <a data-phone-link href="tel:+919621216695">+91 96212 16695</a><br>
                <span><span data-t="hi">टैप करके कॉल करें</span><span data-t="en">Tap to call the clinic</span></span>
              </div>
            </div>
            <div class="contact-row" data-optional-email>
              <span class="contact-row__icon"><svg aria-hidden="true"><use href="#i-mail"></use></svg></span>
              <div>
                <strong><span data-t="hi">ईमेल</span><span data-t="en">Email</span></strong>
                <a data-mail-link href="#"><span data-t="hi">ईमेल भेजें</span><span data-t="en">Send an email</span></a>
              </div>
            </div>
            <div class="contact-row">
              <span class="contact-row__icon" style="background:#e8faf0;color:#128c4a"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg></span>
              <div>
                <strong><span data-t="hi">WhatsApp</span><span data-t="en">WhatsApp</span></strong>
                <a data-wa-link href="#"><span data-t="hi">WhatsApp चैट खोलें</span><span data-t="en">Open WhatsApp chat</span></a><br>
                <span><span data-t="hi">संदेश भेजने से पहले जाँच लें</span><span data-t="en">Review the message before sending</span></span>
              </div>
            </div>
            <div class="contact-row">
              <span class="contact-row__icon"><svg aria-hidden="true"><use href="#i-clock"></use></svg></span>
              <div>
                <strong><span data-t="hi">सामान्य समय</span><span data-t="en">Opening hours</span></strong>
                <span><span data-t="hi">रोज़ाना सुबह 9:00 बजे से रात 8:00 बजे तक</span><span data-t="en">Every day from 9:00 AM to 8:00 PM</span></span><br>
                <span><span data-t="hi">छुट्टी या उपलब्धता के लिए पहले कॉल करें</span><span data-t="en">Call ahead for closures or availability</span></span>
              </div>
            </div>
          </div>
'''


def build_contact():
    body = f'''
{breadcrumb("../", [("Home", url("")), ("Contact", None)])}
  <section class="section">
    <div class="container">
      <div class="section-head" data-reveal>
        <span class="kicker"><span data-t="hi">हमसे संपर्क करें</span><span data-t="en">Contact us</span></span>
        <h1><span data-t="hi">संपर्क और नक्शा</span><span data-t="en">Contact &amp; directions</span></h1>
        <p class="lead"><span data-t="hi">फोन करके क्लिनिक का पता और उपलब्धता कन्फर्म कर लें। रोहित हेल्थ केयर सेंटर, मार्केट इंदौईपुर, रामनगर, अम्बेडकर नगर, उत्तर प्रदेश में है।</span><span data-t="en">Call to confirm the address and availability before travelling. Rohit Health Care Center is at Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh.</span></p>
      </div>

      <div class="contact__grid">
{CONTACT_CARD}
        <div class="map-wrap" data-reveal>
          <iframe class="map-frame" data-maps-embed title="Google Maps search for Market Indaipur, Ramnagar, Ambedkar Nagar" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=Market%20Indaipur%2C%20Ramnagar%2C%20Ambedkar%20Nagar%2C%20Uttar%20Pradesh&amp;t=&amp;z=12&amp;ie=UTF8&amp;iwloc=&amp;output=embed"></iframe>
          <p class="map-note"><span data-t="hi">नोट: यह क्षेत्र के लिए मैप खोज है, सटीक क्लिनिक पिन नहीं। सही रास्ते के लिए फोन पर लोकेशन की पुष्टि करें।</span><span data-t="en">Note: this is a map search for the area, not an exact clinic pin. Please confirm directions by phone before travelling.</span></p>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--tint">
    <div class="container">
      <div class="grid grid--2">
        <div class="card" style="padding:clamp(1.2rem,3vw,2rem)" data-reveal>
          <h2 style="font-size:clamp(1.4rem,2.6vw,1.9rem)"><span data-t="hi">क्लिनिक की जानकारी</span><span data-t="en">Clinic information</span></h2>
          <dl class="info-table" style="margin-top:1rem">
            <div class="info-table__row"><dt><span data-t="hi">नाम</span><span data-t="en">Name</span></dt><dd>Rohit Health Care Center</dd></div>
            <div class="info-table__row"><dt><span data-t="hi">डॉक्टर</span><span data-t="en">Doctor</span></dt><dd>Dr. Ravi Chauhan — <span data-t="hi">सामान्य चिकित्सक और हेल्थ कंसल्टेंट</span><span data-t="en">General Physician &amp; Health Consultant</span></dd></div>
            <div class="info-table__row"><dt><span data-t="hi">पता</span><span data-t="en">Address</span></dt><dd><span data-t="hi">मार्केट इंदौईपुर, रामनगर, अम्बेडकर नगर, उत्तर प्रदेश, भारत</span><span data-t="en">Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh, India</span></dd></div>
            <div class="info-table__row"><dt><span data-t="hi">फोन / WhatsApp</span><span data-t="en">Phone / WhatsApp</span></dt><dd><a data-phone-link href="tel:+919621216695">+91 96212 16695</a></dd></div>
            <div class="info-table__row"><dt><span data-t="hi">खुलने का समय</span><span data-t="en">Opening hours</span></dt><dd><span data-t="hi">सोमवार – रविवार, 9:00 AM – 8:00 PM</span><span data-t="en">Monday – Sunday, 9:00 AM – 8:00 PM</span></dd></div>
          </dl>
        </div>
        <div class="card" style="padding:clamp(1.2rem,3vw,2rem)" data-reveal>
          <h2 style="font-size:clamp(1.4rem,2.6vw,1.9rem)"><span data-t="hi">यात्रा कैसे करें</span><span data-t="en">How to reach us</span></h2>
          <ul class="checklist" style="margin-top:1rem">
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">Google Maps पर “Rohit Health Care Center, Market Indaipur” खोजें।</span><span data-t="en">Search for “Rohit Health Care Center, Market Indaipur” on Google Maps.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">आने से पहले फोन करके क्लिनिक खुला है या नहीं, यह जाँच लें।</span><span data-t="en">Call before you travel to confirm the clinic is open and available.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">विशेष जाँच की ज़रूरत हो तो पहले पूछ लें, क्योंकि हर जाँच हर दिन उपलब्ध नहीं होती।</span><span data-t="en">If you need a specific test, ask in advance — not every test is available every day.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">पुरानी रिपोर्ट और दवाओं की सूची साथ रखें।</span><span data-t="en">Carry any earlier reports and your list of current medicines.</span></li>
          </ul>
          <div class="btn-row" style="margin-top:1.2rem">
            <a class="btn btn-primary" data-phone-link href="tel:+919621216695"><svg aria-hidden="true"><use href="#i-phone"></use></svg><span data-t="hi">कॉल करें</span><span data-t="en">Call</span></a>
            <a class="btn btn-wa" data-wa-link href="#"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>WhatsApp</a>
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:1.2rem;padding:clamp(1.2rem,3vw,2rem)" data-reveal>
        <h2 style="font-size:clamp(1.3rem,2.4vw,1.7rem)"><span data-t="hi">हम इन इलाकों में संपर्क के लिए उपलब्ध हैं</span><span data-t="en">Areas we serve</span></h2>
        <div class="btn-row" style="margin-top:1rem">
          <span class="pill"><svg aria-hidden="true"><use href="#i-pin"></use></svg>Market Indaipur</span>
          <span class="pill"><svg aria-hidden="true"><use href="#i-pin"></use></svg>Ramnagar</span>
          <span class="pill"><svg aria-hidden="true"><use href="#i-pin"></use></svg>Ambedkar Nagar</span>
          <span class="pill"><svg aria-hidden="true"><use href="#i-pin"></use></svg>Uttar Pradesh</span>
        </div>
      </div>
    </div>
  </section>
'''
    jsonld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "MedicalClinic",
                "@id": SITE + "/#clinic",
                "name": "Rohit Health Care Center",
                "url": url(""),
                "telephone": "+91-96212-16695",
                "image": OG,
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "Indaipur Market",
                    "addressLocality": "Ramnagar",
                    "addressRegion": "Uttar Pradesh",
                    "addressCountry": "IN",
                },
                "areaServed": [
                    {"@type": "Place", "name": "Indaipur Market"},
                    {"@type": "Place", "name": "Ramnagar"},
                    {"@type": "Place", "name": "Ambedkar Nagar"},
                ],
                "openingHoursSpecification": [{
                    "@type": "OpeningHoursSpecification",
                    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                    "opens": "09:00",
                    "closes": "20:00",
                }],
                "hasMap": "https://www.google.com/maps/search/?api=1&query=Rohit%20Health%20Care%20Center%20Market%20Indaipur%20Ramnagar%20Ambedkar%20Nagar%20Uttar%20Pradesh",
            },
            {
                "@type": "ContactPage",
                "@id": url("contact/") + "#webpage",
                "url": url("contact/"),
                "name": "Contact Rohit Health Care Center",
                "isPartOf": {"@id": SITE + "/#website"},
                "about": {"@id": SITE + "/#clinic"},
                "inLanguage": ["hi-IN", "en-US"],
            },
            crumb_jsonld([
                ("Home", url("")),
                ("Contact", url("contact/")),
            ]),
        ],
    }
    return page(
        path="contact/index.html",
        prefix="../",
        title="Contact & Directions | Rohit Health Care Center, Market Indaipur",
        description="Contact Rohit Health Care Center, Market Indaipur, Ambedkar Nagar. Call +91 96212 16695, WhatsApp us or find us on Google Maps. Open 9 AM - 8 PM.",
        canonical=url("contact/"),
        og_image=OG,
        jsonld=dump(jsonld),
        body=body,
    )


def build_indaipur():
    body = f'''
{breadcrumb("../", [("Home", url("")), ("Indaipur", None)])}
  <section class="hero" style="padding-block:clamp(2.4rem,6vw,4rem) clamp(3rem,7vw,5rem)">
    <div class="hero__mesh" aria-hidden="true"></div>
    <div class="container hero__grid">
      <div class="hero__copy">
        <span class="eyebrow"><svg aria-hidden="true"><use href="#i-pin"></use></svg><span data-t="hi">इंदौईपुर · रामनगर · अम्बेडकर नगर</span><span data-t="en">Indaipur · Ramnagar · Ambedkar Nagar</span></span>
        <h1><span data-t="hi">इंदौईपुर में सामान्य चिकित्सक</span><span data-t="en">A general physician in Indaipur</span></h1>
        <p class="hero__lead">
          <span data-t="hi">मार्केट इंदौईपुर में स्थित रोहित हेल्थ केयर सेंटर, Dr. Ravi Chauhan के साथ सामान्य स्वास्थ्य परामर्श के लिए रोज़ उपलब्ध है। इंदौईपुर, रामनगर और अम्बेडकर नगर के आस-पास के लोगों के लिए यह क्लिनिक निकटतम सामान्य स्वास्थ्य सलाह के लिए एक सरल विकल्प है।</span>
          <span data-t="en">Rohit Health Care Center at Market Indaipur offers everyday general health guidance with Dr. Ravi Chauhan. For people in and around Indaipur, Ramnagar and Ambedkar Nagar, it is a simple nearby option for general medical advice.</span>
        </p>
        <div class="hero__actions">
          <a class="btn btn-primary btn-lg" data-phone-link href="tel:+919621216695"><svg aria-hidden="true"><use href="#i-phone"></use></svg><span data-t="hi">अभी कॉल करें</span><span data-t="en">Call now</span></a>
          <a class="btn btn-wa btn-lg" data-wa-link href="#"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg><span data-t="hi">WhatsApp करें</span><span data-t="en">WhatsApp us</span></a>
        </div>
        <ul class="hero__facts">
          <li><svg aria-hidden="true"><use href="#i-check"></use></svg><span data-t="hi">मार्केट इंदौईपुर में स्थित</span><span data-t="en">Located in Market Indaipur</span></li>
          <li><svg aria-hidden="true"><use href="#i-check"></use></svg><span data-t="hi">रोज़ 9:00 AM – 8:00 PM</span><span data-t="en">Open daily 9 AM – 8 PM</span></li>
          <li><svg aria-hidden="true"><use href="#i-check"></use></svg><span data-t="hi">+91 96212 16695</span><span data-t="en">+91 96212 16695</span></li>
        </ul>
      </div>
      <div class="hero__visual">
        <div class="hero__stage" data-hero-stage>
          <span class="hero__orb" aria-hidden="true"></span>
          <picture class="hero__picture">
            <source srcset="../assets/img/clinic-about-400.avif 400w, ../assets/img/clinic-about-600.avif 600w" type="image/avif">
            <source srcset="../assets/img/clinic-about-400.webp 400w, ../assets/img/clinic-about-600.webp 600w" type="image/webp">
            <img class="hero__photo" src="../assets/img/clinic-about.jpg"
                 width="600" height="800" fetchpriority="high" decoding="async"
                 alt="Dr. Ravi Chauhan at Rohit Health Care Center, Market Indaipur"
                 data-alt-hi="मार्केट इंदौईपुर में रोहित हेल्थ केयर सेंटर में डॉ. रवि चौहान"
                 data-alt-en="Dr. Ravi Chauhan at Rohit Health Care Center, Market Indaipur">
          </picture>
          <div class="hero__glass hero__glass--tl">
            <span class="hero__glass__icon"><svg aria-hidden="true"><use href="#i-clock"></use></svg></span>
            <span><strong><span data-t="hi">9:00 AM – 8:00 PM</span><span data-t="en">9:00 AM – 8:00 PM</span></strong><span data-t="hi">सभी दिन</span><span data-t="en">All days</span></span>
          </div>
          <div class="hero__glass hero__glass--br">
            <span class="hero__glass__icon"><svg aria-hidden="true"><use href="#i-stethoscope"></use></svg></span>
            <span><strong><span data-t="hi">सामान्य चिकित्सक</span><span data-t="en">General Physician</span></strong><span data-t="hi">हर दिन उपलब्ध</span><span data-t="en">Available daily</span></span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="grid grid--2">
        <div data-reveal>
          <span class="kicker"><span data-t="hi">स्थान</span><span data-t="en">Location</span></span>
          <h2><span data-t="hi">क्लिनिक कहाँ है</span><span data-t="en">Where the clinic is</span></h2>
          <p class="lead"><span data-t="hi">रोहित हेल्थ केयर सेंटर मार्केट इंदौईपुर में है — रामनगर, अम्बेडकर नगर, उत्तर प्रदेश। इंदौईपुर मार्केट के आस-पास आने वाले मरीज़ों के लिए यह सामान्य स्वास्थ्य सलाह और नियमित जाँच के लिए उपयोगी पड़कती है।</span><span data-t="en">Rohit Health Care Center sits in Market Indaipur — Ramnagar, Ambedkar Nagar, Uttar Pradesh. For patients coming from around the Indaipur market area, it is a convenient place for general health guidance and routine check-ups.</span></p>
          <ul class="checklist">
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">Google Maps पर “Market Indaipur, Ambedkar Nagar” खोजें।</span><span data-t="en">Search Google Maps for “Market Indaipur, Ambedkar Nagar”.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">आने से पहले +91 96212 16695 पर कॉल करके उपलब्धता जाँच लें।</span><span data-t="en">Call +91 96212 16695 before travelling to confirm availability.</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">रामनगर और अम्बेडकर नगर के अन्य हिस्सों से भी यहाँ निकटतम सामान्य चिकित्सा केंद्र है।</span><span data-t="en">It is also a nearby general physician option for the wider Ramnagar and Ambedkar Nagar area.</span></li>
          </ul>
        </div>
        <div class="card" style="padding:clamp(1.2rem,3vw,2rem)" data-reveal>
          <h3><span data-t="hi">यहाँ उपलब्ध सेवाएँ</span><span data-t="en">Services available here</span></h3>
          <ul class="checklist" style="margin-top:1rem">
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">सामान्य परामर्श</span><span data-t="en">General consultation</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">बुखार और सामान्य बीमारी</span><span data-t="en">Fever &amp; common illness</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">सर्दी, खाँसी और गले की परेशानी</span><span data-t="en">Cold, cough &amp; throat trouble</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">परिवार का स्वास्थ्य</span><span data-t="en">Family health</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">स्वास्थ्य मार्गदर्शन</span><span data-t="en">Health guidance</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">पेट की समस्याएँ और शरीर में दर्द</span><span data-t="en">Stomach problems &amp; body pain</span></li>
            <li><span class="checklist__mark"><svg aria-hidden="true"><use href="#i-check"></use></svg></span><span data-t="hi">निवारक स्वास्थ्य सेवा</span><span data-t="en">Preventive care</span></li>
          </ul>
          <div class="btn-row" style="margin-top:1.2rem">
            <a class="btn btn-primary" href="../index.html#appointment"><svg aria-hidden="true"><use href="#i-calendar"></use></svg><span data-t="hi">अपॉइंटमेंट अनुरोध</span><span data-t="en">Request appointment</span></a>
            <a class="btn btn-ghost" href="../services/"><span data-t="hi">सभी सेवाएँ</span><span data-t="en">All services</span></a>
          </div>
        </div>
      </div>
    </div>
  </section>
'''
    jsonld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "MedicalClinic",
                "@id": SITE + "/#clinic",
                "name": "Rohit Health Care Center",
                "url": url(""),
                "telephone": "+91-96212-16695",
                "description": "General physician and health consultation clinic in Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh. Open daily 9:00 AM to 8:00 PM.",
                "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "Indaipur Market",
                    "addressLocality": "Ramnagar",
                    "addressRegion": "Uttar Pradesh",
                    "addressCountry": "IN",
                },
                "areaServed": [
                    {"@type": "Place", "name": "Indaipur Market"},
                    {"@type": "Place", "name": "Ramnagar"},
                    {"@type": "Place", "name": "Ambedkar Nagar"},
                ],
                "openingHoursSpecification": [{
                    "@type": "OpeningHoursSpecification",
                    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                    "opens": "09:00",
                    "closes": "20:00",
                }],
            },
            {
                "@type": "WebPage",
                "@id": url("indaipur/") + "#webpage",
                "url": url("indaipur/"),
                "name": "General physician in Indaipur — Rohit Health Care Center",
                "isPartOf": {"@id": SITE + "/#website"},
                "about": {"@id": SITE + "/#clinic"},
                "inLanguage": ["hi-IN", "en-US"],
            },
            crumb_jsonld([
                ("Home", url("")),
                ("Indaipur", url("indaipur/")),
            ]),
        ],
    }
    return page(
        path="indaipur/index.html",
        prefix="../",
        title="General Physician in Indaipur | Rohit Health Care Center, Market Indaipur",
        description="General physician in Indaipur at Rohit Health Care Center, Market Indaipur. Everyday health guidance, open daily 9 AM - 8 PM. Call +91 96212 16695.",
        canonical=url("indaipur/"),
        og_image=OG,
        jsonld=dump(jsonld),
        body=body,
    )


def build_404():
    body = '''
  <section class="section" style="padding-block:clamp(3rem,10vw,6rem)">
    <div class="container container--narrow text-center">
      <span class="eyebrow"><svg aria-hidden="true"><use href="#i-info"></use></svg><span data-t="hi">पेज नहीं मिला</span><span data-t="en">Page not found</span></span>
      <h1 style="margin:1.2rem 0 .8rem">404</h1>
      <p class="lead" style="margin:0 auto 2rem"><span data-t="hi">आप जिस पेज की तलाश कर रहे हैं वह मौजूद नहीं है या हटा दिया गया है। नीचे दिए लिंक से आप क्लिनिक की मुख्य जानकारी, सेवाएँ और संपर्क पर पहुँच सकते हैं।</span><span data-t="en">The page you were looking for does not exist or has been moved. Use the links below to reach the clinic's main information, services and contact details.</span></p>
      <div class="btn-row" style="justify-content:center">
        <a class="btn btn-primary" href="index.html"><svg aria-hidden="true"><use href="#i-arrow-right"></use></svg><span data-t="hi">होम पेज पर जाएँ</span><span data-t="en">Go to the home page</span></a>
        <a class="btn btn-ghost" href="services/"><span data-t="hi">सेवाएँ देखें</span><span data-t="en">View services</span></a>
        <a class="btn btn-ghost" href="contact/"><span data-t="hi">संपर्क</span><span data-t="en">Contact</span></a>
        <a class="btn btn-wa" data-wa-link href="#"><svg aria-hidden="true"><use href="#i-whatsapp"></use></svg>WhatsApp</a>
      </div>
    </div>
  </section>
'''
    return page(
        path="404.html",
        prefix="",
        title="Page not found | Rohit Health Care Center",
        description="Page not found. Return to Rohit Health Care Center, Market Indaipur - general physician and health consultation, open daily 9 AM - 8 PM.",
        canonical=url(""),
        og_image=OG,
        robots="noindex, follow",
        jsonld=dump({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "url": url(""),
            "name": "Page not found",
            "isPartOf": {"@id": SITE + "/#website"},
            "about": {"@id": SITE + "/#clinic"},
        }),
        body=body,
    )


if __name__ == "__main__":
    if "--check" in sys.argv:
        _pagekit.CHECK_MODE = True
        ok = all([
            build_services(),
            build_appointment(),
            build_contact(),
            build_indaipur(),
            build_404(),
        ])
        print("generated pages are up to date" if ok else "generated pages are OUT OF DATE")
        raise SystemExit(0 if ok else 1)
    build_services()
    build_appointment()
    build_contact()
    build_indaipur()
    build_404()
    print("done")
