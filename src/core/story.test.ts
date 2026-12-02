/**
 * The story is only reversible if these helpers are pure and well-behaved
 * (SPEC §4.1, §4.2 rules 16, 19). These run in Node; no WebGL needed.
 */
import { describe, expect, it } from 'vitest';
import { inRange, keyed, range, ramp, sceneAt, toP, toVh, walkDistance } from './story';
import { LORONG, makeMonsterPose, monsterPoseAt, WALK_END_VH, WALK_START_VH } from '../world/layout';

describe('story clock', () => {
  it('maps p ↔ vh over 0–860', () => {
    expect(toVh(1)).toBe(860);
    expect(toP(430)).toBe(0.5);
  });

  it('ranges are half-open, so the rooster/Monster swap at 320vh never shows both (rule 19)', () => {
    const rooster = range(0, 320);
    const monster = range(320);
    for (const vh of [319.99, 320, 320.01]) {
      expect(inRange(vh, rooster) !== inRange(vh, monster)).toBe(true);
    }
    expect(inRange(10_000, monster)).toBe(true);
  });

  it('labels scenes per the §3.1 table', () => {
    expect(sceneAt(0)).toBe('hero');
    expect(sceneAt(200)).toBe('transformation');
    expect(sceneAt(500)).toBe('kampung');
    expect(sceneAt(800)).toBe('dapur');
    expect(sceneAt(860)).toBe('kitchen');
  });

  it('ramp and keyed clamp outside their span', () => {
    expect(ramp(-5, 0, 10)).toBe(0);
    expect(ramp(15, 0, 10)).toBe(1);
    const keys = [[100, 2], [200, 4]] as const;
    expect(keyed(0, keys)).toBe(2);
    expect(keyed(150, keys)).toBe(3);
    expect(keyed(999, keys)).toBe(4);
  });
});

describe('walk (rule 16: distance-driven, reversible)', () => {
  it('starts at 0, ends at 1, never goes backwards', () => {
    expect(walkDistance(0)).toBe(0);
    expect(walkDistance(1)).toBeCloseTo(1, 10);
    let prev = -1;
    for (let i = 0; i <= 1000; i++) {
      const d = walkDistance(i / 1000);
      expect(d).toBeGreaterThanOrEqual(prev);
      prev = d;
    }
  });

  it('Monster pose is a pure function of vh', () => {
    const a = monsterPoseAt(555, makeMonsterPose());
    monsterPoseAt(800, makeMonsterPose()); // unrelated call in between
    const b = monsterPoseAt(555, makeMonsterPose());
    expect(b.position.toArray()).toEqual(a.position.toArray());
    expect(b.yaw).toBe(a.yaw);
    expect(b.phase).toBe(a.phase);
  });

  it('stands at the reban facing the camera before the walk, behind the counter facing out after it', () => {
    const start = monsterPoseAt(WALK_START_VH - 50, makeMonsterPose());
    expect(start.position.length()).toBeCloseTo(0, 6);
    expect(start.yaw).toBeCloseTo(0, 6);
    const end = monsterPoseAt(WALK_END_VH + 50, makeMonsterPose());
    expect(end.position.distanceTo(LORONG.points.at(-1)!)).toBeLessThan(1e-6);
    expect(end.yaw).toBeCloseTo(0, 6);
  });
});
