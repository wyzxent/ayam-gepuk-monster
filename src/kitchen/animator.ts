/**
 * Kitchen clips on the rigged Monster (SPEC §5.2–5.3). Time-based on purpose
 * (rule 22). Clip names equal the Director's beat names (anims/kitchen.glb,
 * art/3d/CLEANUP.md), and each clip starts and ends on a named pose, so
 * chains play back to back; any switch still cross-fades over 0.15 s (rule 4).
 *
 * Idle: kitchen_idle loop, a flourish (flex / fan_fire) every 10–15 s, and
 * sneak_timun once after 20 s without input. Reduced motion: hold
 * kitchen_idle frame 0, no clips (§5.5).
 */
import { type ClipSet, loopTime } from '../core/clips';
import type { KitchenDirector } from './director';

const FADE = 0.15;
const IDLE = 'kitchen_idle';

export class KitchenAnimator {
  reducedMotion = false;
  private clock = 0;
  private idleStart = 0;
  private flourish: { name: string; start: number } | null = null;
  private nextFlourish = 10 + Math.random() * 5;
  private sneakDone = false;
  private last: { name: string; time: number } = { name: IDLE, time: 0 };
  private prev: { name: string; time: number } | null = null;
  private fade = 0;

  constructor(
    private readonly clips: ClipSet,
    private readonly director: KitchenDirector,
  ) {}

  /** Kitchen takes the skeleton: start from kitchen_idle frame 0, the story's last pose (rule 21). */
  activate(): void {
    this.clock = 0;
    this.idleStart = 0;
    this.flourish = null;
    this.prev = null;
    this.last = { name: IDLE, time: 0 };
  }

  /** 0–1 through sneak_timun while it plays, else null (the plate hides a timun slice). */
  get sneakProgress(): number | null {
    if (this.flourish?.name !== 'sneak_timun') return null;
    return (this.clock - this.flourish.start) / this.clips.duration('sneak_timun');
  }

  update(dt: number): void {
    this.clock += dt;
    const d = this.director;
    let name = IDLE;
    let time = 0;

    if (this.reducedMotion) {
      // Static pose (§5.5).
    } else if (d.beat && this.clips.has(d.beat)) {
      name = d.beat;
      time = d.progress * this.clips.duration(d.beat);
      this.flourish = null;
      this.idleStart = this.clock;
      this.sneakDone = this.sneakDone && d.idleSeconds > 0;
    } else {
      if (d.idleSeconds < dt * 2) this.sneakDone = false; // input since the last sneak
      if (!this.flourish) {
        if (!this.sneakDone && d.idleSeconds > 20 && this.clips.has('sneak_timun')) {
          this.flourish = { name: 'sneak_timun', start: this.clock };
          this.sneakDone = true;
        } else if (d.idleSeconds > this.nextFlourish) {
          const pick = Math.random() < 0.5 ? 'flex' : 'fan_fire';
          if (this.clips.has(pick)) this.flourish = { name: pick, start: this.clock };
          this.nextFlourish = d.idleSeconds + 10 + Math.random() * 5;
        }
      }
      if (this.flourish) {
        const t = this.clock - this.flourish.start;
        if (t < this.clips.duration(this.flourish.name)) {
          name = this.flourish.name;
          time = t;
        } else {
          this.flourish = null;
          this.idleStart = this.clock;
        }
      }
      if (name === IDLE) time = loopTime(this.clock - this.idleStart, this.clips.duration(IDLE));
      if (d.idleSeconds < 0.05) this.nextFlourish = 10 + Math.random() * 5;
    }

    if (name !== this.last.name) {
      this.prev = { ...this.last };
      this.fade = FADE;
    }
    this.fade = Math.max(0, this.fade - dt);
    this.last = { name, time };

    const c = this.clips;
    c.begin();
    if (this.prev && this.fade > 0) c.set(this.prev.name, this.prev.time, this.fade / FADE);
    c.set(name, time, 1);
    c.apply();
  }
}
