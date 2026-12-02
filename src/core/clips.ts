/**
 * Skeletal clips, scrubbed (SPEC §1 "Scrubbing a skeletal clip by scroll",
 * §4.2 rule 15). Every action is played once and paused; each frame the
 * caller sets (time, weight) for the clips it wants, and `apply()` poses the
 * skeleton with mixer.update(0). No real-time advance happens here, so the
 * pose is a pure function of whatever the caller passes in.
 *
 * Weights are normalised in apply(), so cross-fades never blend toward the
 * bind pose.
 */
import { AnimationMixer, type AnimationAction, type AnimationClip, type Object3D } from 'three';

export class ClipSet {
  readonly mixer: AnimationMixer;
  private readonly actions = new Map<string, AnimationAction>();
  private readonly pending = new Map<string, { time: number; weight: number }>();

  constructor(
    private readonly root: Object3D,
    clips: readonly AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root);
    this.add(clips);
  }

  /** Add clips that target this skeleton (e.g. kitchen.glb arriving after story.glb). */
  add(clips: readonly AnimationClip[]): void {
    const root = this.root;
    for (const clip of clips) {
      if (this.actions.has(clip.name)) continue;
      // Only clips whose tracks target this skeleton (story.glb holds both rigs).
      const first = clip.tracks[0]?.name.split('.')[0];
      if (!first || !root.getObjectByName(first)) continue;
      const action = this.mixer.clipAction(clip);
      action.play();
      action.paused = true;
      action.setEffectiveWeight(0);
      this.actions.set(clip.name, action);
    }
  }

  get names(): string[] {
    return [...this.actions.keys()];
  }
  has(name: string): boolean {
    return this.actions.has(name);
  }
  duration(name: string): number {
    return this.actions.get(name)?.getClip().duration ?? 0;
  }

  /** Start a new pose: forget last frame's requests. */
  begin(): void {
    this.pending.clear();
  }

  /** Request clip `name` at `time` seconds (clamped into the clip) with `weight`. Weights add up per clip. */
  set(name: string, time: number, weight: number): void {
    if (weight <= 0 || !this.actions.has(name)) return;
    const prev = this.pending.get(name);
    if (prev) prev.weight += weight;
    else this.pending.set(name, { time, weight });
  }

  /** Pose the skeleton from the requested clips. */
  apply(): void {
    let total = 0;
    for (const p of this.pending.values()) total += p.weight;
    for (const [name, action] of this.actions) {
      const p = this.pending.get(name);
      if (!p || total <= 0) {
        action.setEffectiveWeight(0);
        continue;
      }
      const d = action.getClip().duration;
      action.time = Math.min(Math.max(p.time, 0), d - 1e-4);
      action.setEffectiveWeight(p.weight / total);
    }
    this.mixer.update(0);
  }
}

/** Loop a time into [0, duration). */
export const loopTime = (t: number, duration: number): number => (duration > 0 ? ((t % duration) + duration) % duration : 0);
