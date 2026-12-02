/**
 * Mouse parallax + story shake (SPEC §3.1, §4.2 rule 20).
 *
 * Parallax is damped and additive (Halo rule 9): never part of the pure
 * story value, only an offset on top. Weight per scene from §3.1: full in the
 * hero (±0.4 m), 30% in the transformation (off 300–340vh), 25% kampung,
 * 20% dapur. Touch devices get a slow auto drift instead. Reduced motion: off.
 *
 * Shake is seeded value noise of vh, never Math.random (rule 20): the same
 * scroll position always gives the same shake.
 */
import { keyed, ramp, seeded } from './story';
import type { CameraRig } from './cameraRig';

const TABLE = (() => {
  const r = seeded(20261130);
  return Float32Array.from({ length: 512 }, () => r() * 2 - 1);
})();

/** Smooth 1D value noise in [-1, 1]. Pure. */
export function noise1(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = TABLE[((i % 512) + 512) % 512]!;
  const b = TABLE[(((i + 1) % 512) + 512) % 512]!;
  const s = f * f * (3 - 2 * f);
  return a + (b - a) * s;
}

/** Story shake offset (m) at vh: 260–310vh, amplitude rising with the Meter Pedas. */
export function shakeAt(vh: number, out: { x: number; y: number }): void {
  const amp = vh >= 260 && vh < 312 ? 0.004 + ramp(vh, 260, 310) * 0.028 : 0;
  out.x = noise1(vh * 1.9) * amp;
  out.y = noise1(vh * 2.3 + 100) * amp;
}

export function parallaxWeight(vh: number): number {
  if (vh >= 300 && vh < 340) return 0;
  return keyed(vh, [
    [100, 1],
    [140, 0.3],
    [300, 0.3],
    [420, 0.3],
    [440, 0.25],
    [700, 0.25],
    [720, 0.2],
  ]);
}

export class Parallax {
  private tx = 0;
  private ty = 0;
  enabled = true;

  constructor(private readonly coarse: boolean) {
    if (!coarse) {
      addEventListener(
        'pointermove',
        (e) => {
          this.tx = (e.clientX / innerWidth) * 2 - 1;
          this.ty = (e.clientY / innerHeight) * 2 - 1;
        },
        { passive: true },
      );
    }
  }

  update(rig: CameraRig, vh: number, t: number, dt: number): void {
    if (!this.enabled) {
      rig.parallax.x = rig.parallax.y = 0;
      return;
    }
    if (this.coarse) {
      // Slow auto drift instead of mouse (§8.1).
      this.tx = Math.sin(t * 0.15) * 0.5;
      this.ty = Math.sin(t * 0.11) * 0.3;
    }
    const k = Math.min(1, dt * 2.5);
    rig.parallax.x += (this.tx * 0.4 - rig.parallax.x) * k;
    rig.parallax.y += (-this.ty * 0.2 - rig.parallax.y) * k;
    rig.parallax.weight = parallaxWeight(vh);
  }
}
