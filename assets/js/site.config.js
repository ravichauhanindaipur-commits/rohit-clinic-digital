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
    whatsapp: "919621216695"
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
    query: "Rohit Health Care Center, Market Indaipur, Ramnagar, Ambedkar Nagar, Uttar Pradesh",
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
   * CONFIG: optional booking endpoint.
   * Leave empty ("") to use the WhatsApp hand-off flow (current behaviour).
   * When a URL is configured the form POSTs JSON (name, phone, date, time,
   * reason, reference) so patient details never travel inside a URL.
   * Example: "https://your-backend.example.com/api/appointments"
   */
  bookingEndpoint: "",

  /**
   * CONFIG: optional spam-protection token for a hosted form service.
   * Leave empty when bookingEndpoint is empty. Never commit real keys.
   */
  bookingToken: ""
};
