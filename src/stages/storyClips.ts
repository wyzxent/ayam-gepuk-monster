/**
 * Which story clip plays where (SPEC §3.1), as pure functions of story vh.
 * Clip names and lengths come from public/anims/story.glb (art/3d/CLEANUP.md).
 *
 * Each segment maps [start, end] vh onto the whole clip; neighbours
 * cross-fade over FADE vh (rule 15: weights are pure functions of p too).
 * The walk is the exception: its time comes from distance (rule 16).
 */
import { loopTime, type ClipSet } from '../core/clips';
import { ramp, smooth } from '../core/story';

const FADE = 6;

interface Segment {
  clip: string;
  start: number;
  end: number;
  /** How the clip time is computed. Default: whole clip across [start, end]. */
  time?: 'span' | 'idle' | 'walk' | 'first';
}

/** Rooster: asleep in the reban, wakes, pecks the chilli, shudders (§3.1 scene 2). */
export const ROOSTER_SEGMENTS: readonly Segment[] = [
  { clip: 'sleep', start: -Infinity, end: 170, time: 'idle' },
  { clip: 'wake', start: 170, end: 220 },
  { clip: 'peck_chili', start: 220, end: 260 }, // swallow at 1.2/1.6 s → 250vh, when the chilli vanishes
  { clip: 'shudder', start: 260, end: 312 },
];

/**
 * Monster: roar 330–380, flex 380–425, stomp the lorong, stop behind the
 * counter, tie the headband, settle on kitchen_idle frame 0 — the exact pose
 * the Kitchen Director starts from (rule 21).
 */
export const MONSTER_SEGMENTS: readonly Segment[] = [
  { clip: 'roar', start: 320, end: 380 },
  { clip: 'flex', start: 380, end: 425 },
  { clip: 'stomp_walk', start: 431, end: 752, time: 'walk' },
  { clip: 'stop', start: 752, end: 782 },
  { clip: 'tie_headband', start: 782, end: 818 },
  { clip: 'kitchen_idle', start: 824, end: Infinity, time: 'first' },
];

export interface ClipContext {
  /** Idle seconds (t), for looping idles only. */
  t: number;
  /** 0–1 walk phase from distance (world/layout). */
  walkPhase: number;
}

/** Request the segment clips for `vh` on `set`. Caller does begin()/apply(). */
export function scheduleClips(set: ClipSet, segments: readonly Segment[], vh: number, ctx: ClipContext): void {
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i]!;
    const first = i === 0;
    const last = i === segments.length - 1;
    const wIn = first ? 1 : smooth(vh, s.start - FADE, s.start + FADE);
    const wOut = last ? 1 : 1 - smooth(vh, s.end - FADE, s.end + FADE);
    // Before the first segment starts, hold its first frame; after the last, hold its pose.
    const w = Math.min(wIn, wOut);
    if (w <= 0) continue;
    const d = set.duration(s.clip);
    let time: number;
    switch (s.time) {
      case 'idle':
        time = loopTime(ctx.t, d);
        break;
      case 'walk':
        time = ctx.walkPhase * d;
        break;
      case 'first':
        time = 0;
        break;
      default:
        time = ramp(vh, s.start, s.end) * d;
    }
    set.set(s.clip, time, w);
  }
}
