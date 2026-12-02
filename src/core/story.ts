/**
 * Story clock and pure helpers (SPEC §3, §4).
 *
 * All story positions are in "story vh": desktop vh of scroll, 0–860. Mobile
 * scrolls 0.7× as far (A4) but uses the same story-vh numbers, because the
 * ScrollTrigger maps whatever the real scroll distance is onto 0–860.
 *
 * Everything here is a pure function. No state, no time.
 */

export const STORY_VH = 860;
export const MOBILE_STORY_SCALE = 0.7;

/** p (0–1) → story vh (0–860). */
export const toVh = (p: number): number => p * STORY_VH;
/** story vh → p. */
export const toP = (vh: number): number => vh / STORY_VH;

/** Half-open range [start, end) in story vh. `end` may be Infinity (kitchen onward). */
export interface VhRange {
  readonly start: number;
  readonly end: number;
}
export const range = (start: number, end = Infinity): VhRange => ({ start, end });
export const inRange = (vh: number, r: VhRange): boolean => vh >= r.start && vh < r.end;

export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** 0 before a, 1 after b, linear between. */
export const ramp = (vh: number, a: number, b: number): number => clamp((vh - a) / (b - a));

/** Smoothstep version of ramp. */
export const smooth = (vh: number, a: number, b: number): number => {
  const t = ramp(vh, a, b);
  return t * t * (3 - 2 * t);
};

/** Rises over [a, b], holds, falls over [c, d]. For fades in and out. */
export const window4 = (vh: number, a: number, b: number, c: number, d: number): number =>
  Math.min(smooth(vh, a, b), 1 - smooth(vh, c, d));

/**
 * Piecewise keyframes with smoothstep between keys. `keys` must be sorted by vh.
 * Holds the first/last value outside the keyed span.
 */
export function keyed(vh: number, keys: ReadonlyArray<readonly [number, number]>): number {
  const first = keys[0]!;
  if (vh <= first[0]) return first[1];
  for (let i = 1; i < keys.length; i++) {
    const [v1, x1] = keys[i]!;
    if (vh <= v1) {
      const [v0, x0] = keys[i - 1]!;
      return lerp(x0, x1, smooth(vh, v0, v1));
    }
  }
  return keys[keys.length - 1]![1];
}

/**
 * Normalised distance along a walk with constant speed in the middle and
 * quadratic speed-up / slow-down at the ends. u in 0–1, `ease` = fraction of
 * the walk spent accelerating (and decelerating). Pure, monotonic, reversible.
 */
export function walkDistance(u: number, easeIn = 0.06, easeOut = 0.12): number {
  u = clamp(u);
  // Velocity profile: ramps 0→1 over easeIn, holds 1, ramps 1→0 over easeOut.
  const total = 1 - easeIn / 2 - easeOut / 2;
  let d: number;
  if (u < easeIn) d = (u * u) / (2 * easeIn);
  else if (u < 1 - easeOut) d = easeIn / 2 + (u - easeIn);
  else {
    const r = 1 - u;
    d = total - (r * r) / (2 * easeOut);
  }
  return d / total;
}

/** Deterministic PRNG (mulberry32) for seeded debris, layout jitter, etc. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scene ranges from the §3.1 master table. Used for the dev GUI and live-region chapter names. */
export const SCENES = [
  { id: 'hero', range: range(0, 120) },
  { id: 'transformation', range: range(120, 420) },
  { id: 'kampung', range: range(420, 700) },
  { id: 'dapur', range: range(700, 860) },
  { id: 'kitchen', range: range(860) },
] as const;

export function sceneAt(vh: number): (typeof SCENES)[number]['id'] {
  for (const s of SCENES) if (inRange(vh, s.range)) return s.id;
  return 'hero';
}
