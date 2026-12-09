// ======================================================================
// BRAND YA KAMPUNI: jaza hapa tu.
//
// Kila ukurasa, invoice, risiti, PDF, kitambulisho cha staff, email na
// ujumbe wa WhatsApp/SMS vinasoma jina na mawasiliano kutoka hapa.
//
// LOGO: weka faili zako ndani ya public/ kwa majina haya (badilisha
// zilizopo, ni picha tupu kwa sasa):
//   public/logo-mark.png     logo kuu (mraba), dashboard + invoice A4/PDF
//   public/logo-icon.png     logo ndogo, risiti za thermal
//   public/icons/*.png       icon za app ya simu (PWA), saizi zilezile
//
// RANGI: badilisha --color-brand-* kwenye src/app/globals.css (skrini)
// na COLORS hapa chini (PDF na print).
// ======================================================================

export const COMPANY = {
  /** Jina la biashara, mf. "Jina Home Care" */
  name: "Divine Home Care",
  /** Jina rasmi la kisheria, mf. "Jina Home Care Services Ltd" */
  legalName: "Divine Home Care Services",
  /** Kauli mbiu fupi */
  tagline: "Exceptional Care. Dignity at Home.",
  website: "",
  email: "",
  social: "",
  address: "",
  phone: "0627858827",
  whatsapp: "+255627858827",
  /** Namba ya malipo (Lipa Namba / M-Pesa / Tigo Pesa) */
  paymentNumber: "",
  paymentAccountName: "",
  logoMark: "/logo-mark.png",
  logoIcon: "/logo-icon.png",
} as const;

/** Rangi za PDF/print: bluu na dhahabu ya Divine. */
export const COLORS = {
  primary: "#0B4FB3",
  accent: "#F2A900",
  light: "#F5F8FD",
  line: "#DCE5F2",
  gray: "#6B7280",
} as const;

/** "Jina ERP", au "ERP" tu jina likiwa bado tupu. */
export const APP_NAME = COMPANY.name ? `${COMPANY.name} ERP` : "ERP";
