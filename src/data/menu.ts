/**
 * Menu data (SPEC §6.7, A8). Source: the stall's menu board photo, Nov 2026.
 *
 * Prices are explicit, one number per set, NOT computed from base + add-on,
 * so the owner can change any single price without touching the others.
 * Names come from copy.ts (A7); this file holds no display strings.
 *
 * Checked by src/data/menu.test.ts against the §6.7 table.
 */
import { copy } from '../copy';

export type Protein = 'ayam' | 'talapia' | 'keli';
export type SetCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
export type AddonId = 'telur' | 'bayam' | 'paru' | 'kobis' | 'inoki' | 'kangkung' | 'cendawan';
/** Food sets only in v1. Drinks/extras get their own category later (A8). */
export type MenuCategory = 'set';

export interface MenuSet {
  /** Stable id, e.g. "ayam-B". Used for cart keys and food image names. */
  id: `${Protein}-${SetCode}`;
  category: MenuCategory;
  protein: Protein;
  code: SetCode;
  /** Display name from copy, e.g. "Ayam Gepuk + Telur". */
  name: string;
  priceRM: number;
  addon: AddonId | null;
  /**
   * Image path stem under public/, e.g. "food/ayam-B". Files are
   * `${image}-{480|800|1200}.{avif|webp}` (§9.6), made by `npm run assets:food`.
   * AI placeholders until real photos or owner OK (A11).
   */
  image: string;
}

export const PROTEINS: readonly Protein[] = ['ayam', 'talapia', 'keli'];
export const SET_CODES: readonly SetCode[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

/** What each set letter adds. Same for every protein (§6.7). */
export const SET_ADDON: Readonly<Record<SetCode, AddonId | null>> = {
  A: null,
  B: 'telur',
  C: 'bayam',
  D: 'paru',
  E: 'kobis',
  F: 'inoki',
  G: 'kangkung',
  H: 'cendawan',
};

/** Every set comes with these (§6.7). Ids only; the plate slots use them (§5.3 rule 5). */
export const INCLUDED = ['nasi', 'sambal', 'timun', 'kobis'] as const;

// Prices in RM, laid out like the board: one row per set, one column per protein.
// prettier-ignore
const PRICE_RM: Readonly<Record<SetCode, Readonly<Record<Protein, number>>>> = {
  //      ayam      talapia      keli
  A: { ayam: 10, talapia: 17, keli: 12 },
  B: { ayam: 12, talapia: 19, keli: 14 },
  C: { ayam: 13, talapia: 20, keli: 15 },
  D: { ayam: 14, talapia: 21, keli: 16 },
  E: { ayam: 13, talapia: 20, keli: 15 },
  F: { ayam: 14, talapia: 21, keli: 16 },
  G: { ayam: 13, talapia: 20, keli: 15 },
  H: { ayam: 14, talapia: 21, keli: 16 },
};

function buildSet(protein: Protein, code: SetCode): MenuSet {
  const addon = SET_ADDON[code];
  const dish = copy.menu.proteins[protein].dish;
  return {
    id: `${protein}-${code}`,
    category: 'set',
    protein,
    code,
    name: copy.menu.setName(dish, addon ? copy.menu.addons[addon] : null),
    priceRM: PRICE_RM[code][protein],
    addon,
    image: `food/${protein}-${code}`,
  };
}

/** All 24 sets, protein-major (Ayam A–H, Talapia A–H, Keli A–H). */
export const MENU: readonly MenuSet[] = Object.freeze(
  PROTEINS.flatMap((p) => SET_CODES.map((c) => Object.freeze(buildSet(p, c)))),
);

const BY_ID = new Map(MENU.map((s) => [s.id, s]));

export function getSet(protein: Protein, code: SetCode): MenuSet {
  const set = BY_ID.get(`${protein}-${code}`);
  if (!set) throw new Error(`menu: no set ${protein}-${code}`);
  return set;
}

export function setsFor(protein: Protein): readonly MenuSet[] {
  return MENU.filter((s) => s.protein === protein);
}

/** Cheapest and dearest set, for JSON-LD priceRange and "Dari RM10" (§6.4, §6.11). */
export function priceRange(): { min: number; max: number } {
  const prices = MENU.map((s) => s.priceRM);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Default kitchen state on arrival (§4.4 far jumps). */
export const DEFAULT_SELECTION = { protein: 'ayam', code: 'A' } as const satisfies {
  protein: Protein;
  code: SetCode;
};
