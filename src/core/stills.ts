/**
 * Scene stills (SPEC §7.4 hero poster, §8.2 reduced motion, §8.3 fallback).
 * One list drives all three:
 *   - scripts/capture-stills.mjs renders each `at` frame from the 3D build
 *     into public/stills/{id}-{w}.{avif|webp}
 *   - reduced motion shows the 3D frozen at `at` for the whole range
 *   - the static fallback shows the image for the range, with Ken Burns
 * Transformation = 4 stills, Kampung = 3 (§8.3).
 */
export interface Still {
  id: string;
  /** Range start in story vh; the still holds until the next one. */
  from: number;
  /** The story vh the still is captured at. */
  at: number;
}

export const STILLS: readonly Still[] = [
  { id: 'hero', from: 0, at: 0 },
  { id: 'reban', from: 150, at: 205 },
  { id: 'chili', from: 240, at: 285 },
  { id: 'smoke', from: 300, at: 318 },
  { id: 'roar', from: 335, at: 365 },
  { id: 'kampung-1', from: 425, at: 470 },
  { id: 'kampung-2', from: 515, at: 550 },
  { id: 'kampung-3', from: 595, at: 650 },
  { id: 'dapur', from: 700, at: 800 },
  { id: 'kitchen', from: 830, at: 860 },
];

export function stillFor(vh: number): Still {
  let s = STILLS[0]!;
  for (const x of STILLS) if (vh >= x.from) s = x;
  return s;
}

export const STILL_WIDTHS = [960, 1600, 2400] as const;
