/**
 * Kitchen Director (SPEC §5.3). Pure state machine, no Three.js: the stage
 * and plate read `beat`, `progress`, `shown` and `held`, and listen to events.
 *
 *   target  what the visitor selected (DOM is the source of truth, rule 1)
 *   shown   what is on the plate
 *
 * Rules implemented here:
 *   2  plan protein first, then add-on
 *   3  a target change mid-sequence finishes the current beat at 2× speed, then
 *      re-plans to the latest target; intermediate selections are never cooked;
 *      the plate always matches within 3 s of the last click (plans are sped up
 *      to fit that deadline)
 *   8  snap(): jump shown → target (off screen, reduced motion, far jumps)
 *
 * Time is real time on purpose (rule 22): cooking reacts to clicks, not scroll.
 */
import type { AddonId, Protein } from '../data/menu';

export interface PlateState {
  protein: Protein | null;
  addon: AddonId | null;
}

export type Beat =
  | 'eatProtein'
  | 'pickProtein'
  | 'gepuk'
  | 'plateProtein'
  | 'eatAddon'
  | 'dropAddon'
  | 'toss'
  | 'plateAddon'
  | 'wipe'
  | 'slam'
  | 'thumbsUp';

/** Beat lengths in seconds (§5.2). */
export const BEAT_SECONDS: Readonly<Record<Beat, number>> = {
  eatProtein: 0.5,
  pickProtein: 0.4,
  gepuk: 1.2,
  plateProtein: 0.4,
  eatAddon: 0.3,
  dropAddon: 0.6,
  toss: 0.4,
  plateAddon: 0.4,
  wipe: 0.4,
  slam: 0.4,
  thumbsUp: 0.4,
};

/** The final state must be on screen within 3 s of the last click (rule 3); keep a margin. */
const DEADLINE = 2.7;

export interface DirectorEvents {
  beatStart?(beat: Beat): void;
  /** The three gepuk hits land at these fractions of the gepuk beat. */
  gepukHit?(n: 1 | 2 | 3): void;
  shownChange?(shown: PlateState): void;
  presented?(): void;
}

export class KitchenDirector {
  readonly target: PlateState;
  readonly shown: PlateState;
  /** What the Monster is holding (prop on the hand bone, rule 5). */
  held: { kind: 'protein'; id: Protein } | { kind: 'addon'; id: AddonId } | null = null;
  beat: Beat | null = null;
  /** 0–1 through the current beat. */
  progress = 0;
  /** Seconds with no input, for idle flourishes and sneak_timun (§5.2). */
  idleSeconds = 0;

  private queue: Beat[] = [];
  private speed = 1;
  private interrupted = false;
  private presentPending = false;
  private sinceClick = Infinity;
  private hitsFired = 0;

  constructor(
    initial: PlateState,
    private readonly events: DirectorEvents = {},
  ) {
    this.target = { ...initial };
    this.shown = { ...initial };
  }

  get busy(): boolean {
    return this.beat !== null;
  }
  get settled(): boolean {
    return !this.busy && this.shown.protein === this.target.protein && this.shown.addon === this.target.addon;
  }

  setTarget(next: PlateState): void {
    if (next.protein === this.target.protein && next.addon === this.target.addon) return;
    this.target.protein = next.protein;
    this.target.addon = next.addon;
    this.sinceClick = 0;
    this.idleSeconds = 0;
    if (this.beat) this.interrupted = true;
  }

  /** "Tambah ke order": slam the plate + thumbs-up after any cooking (§5.1). */
  present(): void {
    this.presentPending = true;
    this.idleSeconds = 0;
  }

  /** Rule 8 / reduced motion / far jump: finish instantly, no clip. */
  snap(): void {
    this.queue.length = 0;
    this.beat = null;
    this.progress = 0;
    this.held = null;
    this.interrupted = false;
    this.presentPending = false;
    this.setShown(this.target.protein, this.target.addon);
  }

  update(dt: number): void {
    this.sinceClick += dt;
    // A long frame (slow phone, tab hiccup) carries its leftover time into the next
    // beats, so cooking never falls behind real time and the 3 s promise holds.
    let left = dt;
    for (let guard = 0; guard < 24 && left > 0; guard++) {
      if (!this.beat) {
        this.plan();
        if (!this.beat) {
          this.idleSeconds += left;
          return;
        }
      }
      const rate = (this.interrupted ? 2 : this.speed) / BEAT_SECONDS[this.beat!];
      const need = (1 - this.progress) / rate;
      const step = Math.min(left, need);
      this.progress += step * rate;
      left -= step;

      if (this.beat === 'gepuk') {
        // Hits at 0.2 / 0.6 / 1.0 s of the 1.2 s gepuk clip; GEPUK! pops on the second, big one (§5.1).
        const marks = [1 / 6, 0.5, 5 / 6];
        while (this.hitsFired < 3 && this.progress >= marks[this.hitsFired]! - 1e-9) {
          this.hitsFired++;
          this.events.gepukHit?.(this.hitsFired as 1 | 2 | 3);
        }
      }
      if (this.progress >= 1 - 1e-9) this.finishBeat();
      else return;
    }
  }

  private finishBeat(): void {
    const done = this.beat!;
    this.beat = null;
    this.progress = 0;
    switch (done) {
      case 'eatProtein':
        this.setShown(null, this.shown.addon);
        break;
      case 'plateProtein':
        this.setShown(this.held?.kind === 'protein' ? this.held.id : this.target.protein, this.shown.addon);
        this.held = null;
        break;
      case 'eatAddon':
      case 'wipe':
        this.setShown(this.shown.protein, null);
        break;
      case 'plateAddon':
        this.setShown(this.shown.protein, this.held?.kind === 'addon' ? this.held.id : this.target.addon);
        this.held = null;
        break;
      case 'thumbsUp':
        this.events.presented?.();
        break;
      default:
        break;
    }
    if (this.interrupted) {
      // Drop the rest of the old plan; re-plan from what is actually on the plate.
      this.interrupted = false;
      this.queue.length = 0;
      if (this.held && !this.holdingTarget()) this.held = null;
    }
    this.next();
  }

  private holdingTarget(): boolean {
    const h = this.held;
    return !!h && (h.kind === 'protein' ? h.id === this.target.protein : h.id === this.target.addon);
  }

  /** Build the beat queue from shown → target (rule 2). */
  private plan(): void {
    if (this.queue.length === 0) {
      const q: Beat[] = [];
      const needProtein = this.shown.protein !== this.target.protein;
      const needAddon = this.shown.addon !== this.target.addon;
      if (needProtein) {
        if (this.shown.protein) q.push('eatProtein');
        if (this.target.protein) {
          if (!this.holdingTarget()) q.push('pickProtein');
          q.push('gepuk', 'plateProtein');
        }
      }
      if (needAddon) {
        if (this.shown.addon) q.push('eatAddon');
        // Set A: eat the old add-on, then wipe the spot clean (§5.1).
        q.push(...(this.target.addon ? (['dropAddon', 'toss', 'plateAddon'] as const) : (['wipe'] as const)));
      }
      if (q.length === 0 && this.presentPending) {
        this.presentPending = false;
        q.push('slam', 'thumbsUp');
      }
      if (q.length === 0) return;
      this.queue = q;
      // Speed the whole plan up if it would miss the 3 s deadline.
      const planned = q.reduce((t, b) => t + BEAT_SECONDS[b], 0);
      const left = Math.max(0.6, DEADLINE - this.sinceClick);
      this.speed = this.sinceClick < DEADLINE ? Math.max(1, planned / left) : 1;
    }
    this.next();
  }

  private next(): void {
    const b = this.queue.shift() ?? null;
    this.beat = b;
    this.progress = 0;
    this.hitsFired = 0;
    if (!b) return;
    if (b === 'pickProtein' && this.target.protein) this.held = { kind: 'protein', id: this.target.protein };
    if (b === 'dropAddon' && this.target.addon) this.held = { kind: 'addon', id: this.target.addon };
    this.idleSeconds = 0;
    this.events.beatStart?.(b);
  }

  private setShown(protein: Protein | null, addon: AddonId | null): void {
    if (protein === this.shown.protein && addon === this.shown.addon) return;
    this.shown.protein = protein;
    this.shown.addon = addon;
    this.events.shownChange?.({ ...this.shown });
  }
}
