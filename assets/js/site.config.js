/*!
 * Rohit Clinic Digital — central site configuration.
 * Single source of truth for clinic details, contact actions and integrations.
 * Any value below marked CONFIG is safe to edit; no secrets belong in this file.
 */
window.RHC_CONFIG = {
  clinic: {
    name: "Rohit Health Care Center",
    shortName: "Rohit Clinic",
    brandLine: "Rohit Clinic Digital",
    doctor: "Dr. Ravi Chauhan",
    doctorRole: "General Physician & Health Consultant",
    specialities: ["Primary Care", "General Physician", "Health Consultant"]
  },

  contact: {
    /* CONFIG: verified clinic number (click-to-call + WhatsApp) */
    phone: "+919621216695",
    phoneDisplay: "+91 96212 16695",
    whatsapp: "919621216695",

    /**
     * CONFIG PLACEHOLDER — clinic e-mail address.
     * The clinic has not published an e-mail address, so none was invented.
     * While this is empty the site shows no e-mail link at all: every
     * element marked data-mail-link is removed from the page.
     * To publish one, set it here (for example "clinic@example.org") — the
     * contact card and the footer will then link to it automatically.
     */
    email: ""
  },

  address: {
    street: "Indaipur Market",
    locality: "Ramnagar",
    district: "Ambedkar Nagar",
    region: "Uttar Pradesh",
    country: "IN",
    full: "Indaipur Market, Ramnagar, Ambedkar Nagar, Uttar Pradesh, India",
    fullHi: "इंदौईपुर मार्केट, रामनगर, अम्बेडकर नगर, उत्तर प्रदेश, भारत"
  },

  hours: {
    /* 9:00 AM – 8:00 PM, every day */
    display: "9:00 AM – 8:00 PM",
    displayHi: "सुबह 9:00 बजे – रात 8:00 बजे",
    schema: "Mo-Su 09:00-20:00"
  },

  maps: {
    /* The public query used for the "open in Google Maps" link. */
    query: "Rohit Health Care Center, Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh",

    /**
     * CONFIG PLACEHOLDER — the exact Google Maps place URL for the clinic.
     * Empty: the site links to an area search for Market Indaipur and says
     * so plainly, because no verified clinic pin has been supplied.
     * Set it to the clinic's Google Maps place URL to point the link at the
     * exact pin (it must use the same host, or frame-src needs updating).
     */
    pinUrl: "",

    /**
     * CONFIG PLACEHOLDER — the embed URL for the exact clinic pin.
     * Empty: the map frame shows the area search for Market Indaipur.
     * Set it to the clinic's "Embed a map" URL to show the exact pin.
     */
    embedPinUrl: "",

    embedQuery: "Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh",
    zoom: 14
  },

  site: {
    url: "https://ravichauhanindaipur-commits.github.io/rohit-clinic-digital",
    locale: "hi_IN",
    defaultLang: "hi",
    languages: ["hi", "en"]
  },

  /**
   * CONFIG PLACEHOLDER — booking backend endpoint.
   *
   * Empty (current state): the appointment form prepares a WhatsApp message
   * that the patient reviews and sends, and it never claims a booking is
   * confirmed. Nothing is transmitted by the website.
   *
   * When a URL is configured the form POSTs JSON (name, phone, date, time,
   * reason, reference) to that endpoint instead, so patient details never
   * travel inside a URL. The endpoint must answer 2xx for the request to be
   * reported as received.
   *
   * There is no server in this repository yet, so no URL has been invented.
   * Point this at the clinic's own endpoint when it exists, and add that
   * origin to the connect-src directive of the Content-Security-Policy.
   */
  bookingEndpoint: "",

  /**
   * CONFIG PLACEHOLDER — bearer token for the booking endpoint above.
   * Leave empty while bookingEndpoint is empty. Never commit a real key:
   * inject it at deploy time instead.
   */
  bookingToken: "",

  /**
   * CONFIG: which renderer draws the hero 3D scene.
   *   "auto"  (default) probe WebGL and fall back to Canvas 2D if needed
   *   "webgl" force the WebGL backend
   *   "2d"    force the Canvas 2D backend
   * Use "2d" if a device's WebGL driver misbehaves.
   */
  sceneBackend: "auto",

  /**
   * Machine-readable summary of the integrations that are live. Kept in sync
   * with the values above so the state of the site can be checked at a
   * glance (and by tools/check-site.py).
   */
  features: {
    booking: "whatsapp",   // "whatsapp" | "endpoint"
    email: false,          // true when contact.email is set
    mapPin: false          // true when maps.pinUrl is set
  }
};
