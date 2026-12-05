/**
 * Business details (SPEC A10, §13). Every value the owner has not supplied yet
 * is a named {{PLACEHOLDER}}. `npm run build:release` fails while any remain
 * in the built site (§12).
 *
 * Fill these in, nowhere else.
 */

/** Minutes after midnight, Asia/Kuala_Lumpur. A close earlier than open means "past midnight". */
export interface Shift {
  open: number;
  close: number;
}
/** Index 0 = Ahad (Sunday) … 6 = Sabtu, matching Date#getDay. Empty array = closed that day. */
export type WeeklyHours = readonly (readonly Shift[])[];

export const PLACEHOLDER = /\{\{[A-Z_]+\}\}/;

export const business = {
  /** International format, digits only, e.g. "60123456789". */
  whatsappNumber: '601127187389',
  address: 'Kemaman, Terengganu',
  /** Shown under the address; from the owner's launch post. */
  landmark: 'Berhadapan Nasi Ayam Cik Puan',
  /** Waze / Google search used until exact `geo` is known ("waze restoran selera budu"). */
  mapQuery: 'Restoran Selera Budu, Kemaman, Terengganu',
  /** {{GEO}}: null until the owner gives the stall's coordinates. */
  geo: null as { lat: number; lng: number } | null,
  /** 11 AM – 5 PM every day except Jumaat (owner's launch post). */
  hours: [
    [{ open: 11 * 60, close: 17 * 60 }], // Ahad
    [{ open: 11 * 60, close: 17 * 60 }], // Isnin
    [{ open: 11 * 60, close: 17 * 60 }], // Selasa
    [{ open: 11 * 60, close: 17 * 60 }], // Rabu
    [{ open: 11 * 60, close: 17 * 60 }], // Khamis
    [], // Jumaat: tutup
    [{ open: 11 * 60, close: 17 * 60 }], // Sabtu
  ] as WeeklyHours | null,
  grabFoodUrl: 'https://r.grab.com/o/6v2A7rQ3',
  foodpandaUrl: 'https://foodpanda.go.link/jiJk3',
  social: {
    tiktok: '{{SOCIAL_LINKS}}',
    instagram: '{{SOCIAL_LINKS}}',
    facebook: '{{SOCIAL_LINKS}}',
  },
  domain: '{{DOMAIN}}',
  /** A12: certificate number, only with a valid JAKIM/state certificate. No certification claim is shown otherwise. */
  jakimCertificateNo: null as string | null,
  timeZone: 'Asia/Kuala_Lumpur',
} as const;

export const isPlaceholder = (v: string): boolean => PLACEHOLDER.test(v);
