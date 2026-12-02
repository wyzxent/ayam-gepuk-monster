/**
 * Every user-facing string on the site (SPEC §6, A7).
 *
 * Bahasa Melayu only in v1. To add English later, copy this object's shape
 * into a second locale and pick one at boot; nothing else should contain
 * literal UI text.
 *
 * Templated strings are functions so word order stays in copy, not in code.
 * This module must stay free of DOM/browser APIs: vite.config.ts imports it
 * to fill `%copy:path%` tokens in index.html at build time.
 *
 * Owner sign-off required before launch (A13, §13 "Copy sign-off").
 */

const rm = (n: number): string => `RM${n}`;

export const copy = {
  brand: {
    name: 'Ayam Gepuk Monster',
    /** Shown until the traced logo SVG (§9.1) lands. */
    logoAlt: 'Ayam Gepuk Monster',
  },

  // §6.1 Global
  meta: {
    title: 'Ayam Gepuk Monster — Pedas Padu, Confirm Berapi!',
    description:
      'Ayam gepuk, ikan talapia dan keli gepuk. Set sekali nasi, free refill nasi & sambal. Tengok Monster masak, pilih set, terus order melalui WhatsApp.',
  },
  nav: {
    label: 'Navigasi utama',
    links: {
      story: 'Cerita',
      menu: 'Menu',
      order: 'Order',
      location: 'Lokasi',
    },
    orderButton: 'Order Sekarang',
    soundOff: 'Bunyi: Tutup',
    soundOn: 'Bunyi: Buka',
    skipLink: 'Langkau ke menu',
    // Not in §6: hamburger labels added during build, need owner sign-off (A13).
    menuOpen: 'Buka menu navigasi',
    menuClose: 'Tutup menu navigasi',
  },
  loader: {
    text: 'Monster tengah panaskan kuali…',
    progress: (n: number) => `${n}%`,
  },
  returningChip: 'Dah kenal Monster? Langkau cerita → Menu',

  // §6.2 Scene 1 — Hero
  hero: {
    eyebrow: 'Kini dibuka di Kemaman, Terengganu!',
    h1: 'Pedas Padu, Confirm Berapi!',
    sub: 'Ayam gepuk, ikan talapia & keli gepuk — tentukan tahap kepedasan awak, dari biasa sampai extra spicy. Setiap set datang sekali nasi, sambal, timun & kobis. Free refill nasi & sambal.',
    /** Opening hours line under the hero buttons (owner's launch post). */
    hours: 'Buka 11 AM – 5 PM setiap hari · Tutup hari Jumaat',
    primary: 'Mula cerita',
    secondary: 'Terus ke menu',
    scrollCue: 'Skrol perlahan… ada sesuatu dalam reban tu.',
  },

  // §6.3 Scene 2 — Transformation
  // Story beats are comic speech bubbles, spoken by the rooster / Monster.
  transformation: {
    bubbleWake: 'Hmm? Benda merah apa menyala tu…?',
    bubbleHot: 'PEDASSS!!! Panas… panas… PANASSS!!!',
    meterLabel: 'TAHAP PEDAS',
    meterEnd: 'BERAPI!',
    bubbleRise: 'Arghhh! Aku dah tak tahan! Aku kena masak!!!',
    /** Alt text for the dish in the Monster's thought bubble. */
    dreamAlt: 'Ayam gepuk dengan nasi, sambal, timun dan kobis',
  },

  // §6.4 Scene 3 — Kampung
  kampung: {
    bubbles: [
      'Semua set aku bagi sekali nasi, sambal, timun dan kobis! Tak payah tambah apa-apa!',
      'Nasi & sambal? Tambah je — PERCUMA! Makan sampai puas, aku tak kira!',
      'Tak makan pedas? Sambal aku ada tahap biasa sampai extra spicy. Sekali cuba, confirm nak lagi!',
      'Ayam, talapia, keli — semua aku gepuk! 24 set, dari RM10!',
    ],
  },

  // §6.5 Scene 4 — Dapur
  dapur: {
    bubble: 'Dapur aku dah buka! Api dah menyala. Pilih set awak — tengok aku masak!',
  },

  // §6.6 Menu section
  menu: {
    label: '05 — Menu',
    h2: 'Pilih set awak.',
    sub: 'Tukar lauk, Monster gepuk. Tukar set, Monster goreng.',
    badge: 'FREE REFILL NASI & SAMBAL!',
    included: 'Semua set didatangkan dengan nasi putih, sambal, timun & kobis.',
    setChip: (code: string) => `Set ${code}`,
    quantityLabel: 'Kuantiti',
    addButton: (priceRM: number) => `Tambah ke order · ${rm(priceRM)}`,
    addedToast: (n: number) => `Masuk! ${n} set dalam order.`,
    onomatopoeia: {
      gepuk: 'GEPUK!',
      chusss: 'CHUSSS!',
      nyum: 'NYUM!',
      pap: 'PAP!',
    },
    priceNote: 'Harga boleh berubah. Harga di kedai adalah muktamad.',
    imageAlt: (setName: string) => `${setName}, dihidang dengan nasi putih, sambal, timun dan kobis`,
    tableCaption: 'Menu penuh dan harga',
    tableHeadSet: 'Set',
    price: rm,
    // ── Not in §6: UI labels added during build, need owner sign-off (A13). ──
    tabsLabel: 'Pilih lauk',
    chipsLabel: 'Pilih set',
    qtyDecrease: 'Kurangkan kuantiti',
    qtyIncrease: 'Tambah kuantiti',
    allPrices: 'Lihat semua harga',
    /** Bouncing chat bubble at the foot of the menu board; jumps to Order. */
    orderBubble: 'Dah tak sabar nak makan, nak order terus!',
    addonNone: 'Tiada tambahan',

    /** Protein tab labels (§6.6 Tabs) and the dish name used in set names (§6.7). */
    proteins: {
      ayam: { tab: 'Ayam', dish: 'Ayam Gepuk' },
      talapia: { tab: 'Ikan Talapia', dish: 'Talapia' },
      keli: { tab: 'Ikan Keli', dish: 'Keli Gepuk' },
    },
    /** Add-on names as spelled on the board (§6.7). "Inoki" pending owner check (§13). */
    addons: {
      telur: 'Telur',
      bayam: 'Bayam Crispy',
      paru: 'Paru Crispy',
      kobis: 'Kobis Goreng',
      inoki: 'Inoki Crispy',
      kangkung: 'Kangkung Crispy',
      cendawan: 'Cendawan Crispy',
    },
    /** "Ayam Gepuk" or "Ayam Gepuk + Telur" (§6.7). */
    setName: (dish: string, addon: string | null) => (addon ? `${dish} + ${addon}` : dish),
  },

  // §6.8 Order section
  order: {
    label: '06 — Order',
    h2: 'Lapar dah? Jom order.',
    trayHeading: 'Order awak',
    trayButton: (n: number, totalRM: number) => `Order (${n}) · ${rm(totalRM)}`,
    empty: 'Belum ada apa-apa. Monster tengah tunggu.',
    lineItem: (qty: number, code: string, name: string, lineRM: number) =>
      `${qty}× Set ${code} · ${name} — ${rm(lineRM)}`,
    remove: 'Buang',
    total: (totalRM: number) => `Jumlah: ${rm(totalRM)}`,
    fields: {
      nameLabel: 'Nama',
      namePlaceholder: 'Nama untuk order',
      methodLabel: 'Cara',
      /** Confirm with owner (§13 "Order options"). */
      methodTakeaway: 'Bungkus',
      methodDineIn: 'Makan di kedai',
      noteLabel: 'Nota (pilihan)',
      notePlaceholder: 'Contoh: sambal asing',
      spiceLabel: 'Tahap pedas',
      /** Owner: "ada tahap biasa hingga extra spicy". Middle level to confirm with owner. */
      spice: { biasa: 'Biasa', pedas: 'Pedas', extra: 'Extra Spicy' },
    },
    submit: 'Hantar order melalui WhatsApp',
    helper: 'Order akan dibuka dalam WhatsApp awak. Laman ini tidak simpan sebarang data.',
    errorName: 'Sila isi nama awak.',
    errorEmpty: 'Order masih kosong. Pilih set dulu.',
    deliveryHeading: 'Nak hantar ke rumah?',
    // ── Not in §6: added during build, need owner sign-off (A13). ──
    trayButtonLabel: 'Buka order',
    close: 'Tutup',
    qtyLabel: (name: string) => `Kuantiti ${name}`,
    noJs: 'Order terus melalui WhatsApp',
    whatsappOpened: 'WhatsApp dibuka dengan order awak.',
    grabFood: 'Order di GrabFood',
    foodpanda: 'Order di foodpanda',
    /** WhatsApp message (§6.8). Line format differs from the tray: no "·", and "x" not "×". */
    whatsapp: {
      greeting: 'Salam Ayam Gepuk Monster! Saya nak order:',
      line: (qty: number, code: string, name: string, lineRM: number) =>
        `${qty}x Set ${code} ${name} — ${rm(lineRM)}`,
      total: (totalRM: number) => `Jumlah: ${rm(totalRM)}`,
      method: (m: string) => `Cara: ${m}`,
      spice: (s: string) => `Tahap pedas: ${s}`,
      name: (n: string) => `Nama: ${n}`,
      note: (n: string) => `Nota: ${n}`,
      footer: '(Order dari laman web)',
    },
  },

  // §6.9 Lokasi section
  location: {
    h2: 'Cari Monster di Kemaman.',
    waze: 'Buka di Waze',
    googleMaps: 'Buka di Google Maps',
    loadMap: 'Muat peta',
    hoursHeading: 'Waktu operasi',
    open: 'Buka sekarang',
    closed: (day: string, time: string) => `Dah tutup · Buka semula ${day} ${time}`,
    // ── Not in §6: added during build, need owner sign-off (A13). ──
    days: ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'],
    today: 'hari ini',
    closedDay: 'Tutup',
    shift: (open: string, close: string) => `${open}–${close}`,
    mapTitle: 'Peta lokasi Ayam Gepuk Monster',
    addressLabel: 'Alamat',
    landmark: (near: string, waze: string) => `${near} · Waze: ${waze}`,
    contactHeading: 'Hubungi kami',
    chat: 'Chat di WhatsApp',
    phoneLabel: 'WhatsApp / Telefon',
  },

  // §6.10 Footer
  footer: {
    tagline: 'Rasai kepedasan di setiap suapan.',
    colStory: { heading: 'Cerita', items: ['Reban', 'Bangkit', 'Kampung', 'Dapur'] },
    colMenu: { heading: 'Menu', items: ['Ayam', 'Ikan Talapia', 'Ikan Keli'] },
    colSocial: { heading: 'Ikuti kami', items: ['TikTok', 'Instagram', 'Facebook'] },
    replay: 'Ulang cerita ↑',
    liteMode: 'Mode ringan',
    /** Not in §6: link to CREDITS.md (§8.4), needs owner sign-off. */
    credits: 'Kredit',
    legal: '© 2026 Ayam Gepuk Monster. Hak cipta terpelihara. · Laman web oleh WYZX',
  },

  // ── Not in §6: HUD and a11y labels added during build, need owner sign-off (A13). ──
  hud: {
    railLabel: 'Bab',
    chapterAnnounce: (name: string) => `Bab: ${name}`,
    liteOn: 'Mode ringan: Buka',
    liteOff: 'Mode ringan: Tutup',
  },
  /** Chapter rail ticks (§3.2). */
  chapters: ['01 Reban', '02 Bangkit', '03 Kampung', '04 Dapur', '05 Menu', '06 Order'],
} as const;

export type Copy = typeof copy;

/**
 * Resolve a dotted path ("hero.h1") to a string. Used by the index.html
 * build plugin; throws on missing or non-string paths so typos fail the build.
 */
export function copyAt(path: string): string {
  let node: unknown = copy;
  for (const key of path.split('.')) {
    if (node === null || typeof node !== 'object' || !(key in node)) {
      throw new Error(`copy: no entry at "${path}"`);
    }
    node = (node as Record<string, unknown>)[key];
  }
  if (typeof node !== 'string') throw new Error(`copy: "${path}" is not a string`);
  return node;
}
