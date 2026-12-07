const { JSDOM, VirtualConsole, ResourceLoader } = require("jsdom");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");

/* Only the site's own files are loaded. The pages embed a Google Maps frame:
   fetching it would run Google's own scripts inside jsdom, which leaves the
   document in "loading" state and the deferred site scripts never run. */
class LocalOnlyLoader extends ResourceLoader {
  fetch(url, options) {
    if (url.startsWith("file://")) return super.fetch(url, options);
    return Promise.resolve(Buffer.from(""));
  }
}
const pages = ["index.html", "services/index.html", "appointment/index.html", "contact/index.html", "indaipur/index.html", "404.html"];

let failures = 0;
function check(name, cond, extra) {
  if (cond) {
    console.log("  PASS  " + name);
  } else {
    failures++;
    console.log("  FAIL  " + name + (extra ? " :: " + extra : ""));
  }
}

(async () => {
  for (const p of pages) {
    console.log("\n=== " + p + " ===");
    const errors = [];
    const vc = new VirtualConsole();
    vc.on("jsdomError", (e) => {
      if (!/Not implemented: window\.scrollTo|Could not load img|Not implemented: HTMLCanvasElement/.test(e.message)) {
        errors.push(e.message + (e.detail ? " | " + e.detail : ""));
      }
    });
    vc.on("error", (m) => errors.push("console.error: " + m));

    const dom = await JSDOM.fromFile(path.join(ROOT, p), {
      runScripts: "dangerously",
      resources: new LocalOnlyLoader(),
      pretendToBeVisual: true,
      virtualConsole: vc,
    });
    const { window } = dom;
    window.scrollTo = () => {};
    window.scrollY = 0;
    window.open = (url) => ({ closed: false, __url: url });

    await new Promise((r) => setTimeout(r, 900));

    const doc = window.document;

    check(p + ": no runtime errors", errors.length === 0, errors.join(" || "));

    // config applied
    const wa = doc.querySelector("[data-wa-link]");
    check(p + ": whatsapp link built from config", wa && /wa\.me\/919621216695\?text=/.test(wa.getAttribute("href")));
    const tel = doc.querySelector("[data-phone-link]");
    check(p + ": tel link built from config", tel && tel.getAttribute("href") === "tel:+919621216695");

    // language switch
    const html = doc.documentElement;
    check(p + ": default lang hi", html.getAttribute("data-lang") === "hi" && html.getAttribute("lang") === "hi");
    const enBtn = doc.querySelector('[data-lang-btn="en"]');
    enBtn.dispatchEvent(new window.Event("click", { bubbles: true }));
    check(p + ": switch to EN sets data-lang", html.getAttribute("data-lang") === "en" && html.getAttribute("lang") === "en");
    const enVisible = [...doc.querySelectorAll('[data-t="en"]')].filter((el) => window.getComputedStyle(el).display !== "none");
    const hiVisible = [...doc.querySelectorAll('[data-t="hi"]')].filter((el) => window.getComputedStyle(el).display !== "none");
    check(p + ": EN content visible / HI hidden", enVisible.length > 0 && hiVisible.length === 0, `en=${enVisible.length} hi=${hiVisible.length}`);
    const ph = doc.querySelector("[data-ph-en]");
    if (ph) check(p + ": placeholders swapped", ph.getAttribute("placeholder") === ph.getAttribute("data-ph-en"));
    doc.querySelector('[data-lang-btn="hi"]').dispatchEvent(new window.Event("click", { bubbles: true }));
    check(p + ": switch back to HI", html.getAttribute("data-lang") === "hi");

    // drawer
    const toggle = doc.querySelector("[data-drawer-toggle]");
    if (toggle) {
      toggle.dispatchEvent(new window.Event("click", { bubbles: true }));
      check(p + ": drawer opens", doc.querySelector("[data-drawer]").classList.contains("is-open"));
      check(p + ": body locked", doc.body.classList.contains("is-locked"));
      const close = doc.querySelector("[data-drawer-close]");
      close.dispatchEvent(new window.Event("click", { bubbles: true }));
      check(p + ": drawer closes", !doc.querySelector("[data-drawer]").classList.contains("is-open"));
    }

    // appointment form validation
    const form = doc.querySelector("[data-appointment-form]");
    if (form) {
      const status = doc.querySelector("[data-form-status]");
      // invalid submit (empty)
      form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
      check(p + ": empty form rejected", status.classList.contains("is-visible") && status.className.includes("form-status--err"));
      check(p + ": field error shown", !!doc.querySelector(".has-error"));

      // fill valid data
      form.querySelector('[name="patientName"]').value = "रमेश कुमार";
      form.querySelector('[name="patientPhone"]').value = "98765 43210";
      form.querySelector('[name="visitDate"]').value = "";
      form.querySelector('[name="visitTime"]').value = "सुबह 9–11 बजे";
      form.querySelector('[name="reason"]').value = "बुखार";
      let opened = null;
      window.open = (url) => { opened = url; return { closed: false }; };
      form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
      check(p + ": valid form opens WhatsApp with prefilled message", !!opened && /wa\.me\/919621216695/.test(opened));
      check(p + ": prefilled message carries the name", !!opened && decodeURIComponent(opened).includes("रमेश कुमार"));
      check(p + ": prefilled message carries the phone", !!opened && decodeURIComponent(opened).includes("98765 43210"));
      check(p + ": status shown, not a false confirmation", status.classList.contains("is-visible") && !status.className.includes("form-status--ok"));

      // invalid phone
      form.querySelector('[name="patientPhone"]').value = "12345";
      form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
      check(p + ": invalid phone rejected", !!doc.querySelector('[data-field="patientPhone"].has-error'));

      // honeypot
      form.querySelector('[name="patientPhone"]').value = "9876543210";
      form.querySelector('[name="website"]').value = "spam";
      opened = null;
      form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
      check(p + ": honeypot blocks the request", opened === null);
    }

    // date input min set to today
    const dateInput = doc.querySelector('[name="visitDate"]');
    if (dateInput) {
      const today = new Date();
      const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      check(p + ": past dates blocked by min attribute", dateInput.getAttribute("min") === local);
    }

    window.close();
  }

  console.log("\n" + (failures === 0 ? "ALL DOM TESTS PASSED" : failures + " DOM TEST FAILURE(S)"));
  process.exit(failures === 0 ? 0 : 1);
})();
