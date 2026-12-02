/**
 * Quality tiers (SPEC §7.3). M1 has the table and a boot guess; the runtime
 * frame-time monitor and auto-drop to fallback come in M6.
 *
 * Override for testing: ?tier=high|medium|low
 */
export type TierName = 'high' | 'medium' | 'low';

export interface Tier {
  name: TierName;
  dprCap: number;
  msaa: boolean;
  fireflies: number;
  smokeParticles: number;
  debrisPieces: number;
  kitchenFx: number;
  houses: number;
  trees: number;
  bloom: 'half' | 'quarter' | 'none';
  shadows: 'full' | 'monster' | 'blob';
}

export const TIERS: Readonly<Record<TierName, Tier>> = {
  high: { name: 'high', dprCap: 2.0, msaa: true, fireflies: 300, smokeParticles: 4000, debrisPieces: 60, kitchenFx: 600, houses: 4, trees: 40, bloom: 'half', shadows: 'full' },
  medium: { name: 'medium', dprCap: 1.5, msaa: true, fireflies: 150, smokeParticles: 2000, debrisPieces: 40, kitchenFx: 300, houses: 3, trees: 25, bloom: 'quarter', shadows: 'monster' },
  low: { name: 'low', dprCap: 1.25, msaa: false, fireflies: 60, smokeParticles: 800, debrisPieces: 24, kitchenFx: 120, houses: 2, trees: 12, bloom: 'none', shadows: 'blob' },
};

/** Mobile = ≤ 768px or coarse pointer (§8.1). */
export const MOBILE_QUERY = '(max-width: 768px), (pointer: coarse)';
export const isMobile = (): boolean => matchMedia(MOBILE_QUERY).matches;

/**
 * Stacked layout: the 3D on top, the menu on the stall front below (§5.4).
 * Narrow OR portrait, so a portrait tablet stacks too and a landscape tablet
 * gets the side panel. The camera framing (K0.mobile) and the CSS must agree:
 * keep this in sync with the `(max-width: 768px), (orientation: portrait)`
 * media queries in styles.css / ui.css.
 */
export const STACKED_QUERY = '(max-width: 768px), (orientation: portrait)';
export const isStacked = (): boolean => matchMedia(STACKED_QUERY).matches;

export function guessTier(search = location.search): Tier {
  const forced = new URLSearchParams(search).get('tier');
  if (forced === 'high' || forced === 'medium' || forced === 'low') return TIERS[forced];
  if (isMobile()) return TIERS.low;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem <= 4) return TIERS.medium;
  return TIERS.high;
}

export function hasWebGL2(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}
