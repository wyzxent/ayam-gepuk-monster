/**
 * Kitchen QA, logic half (SPEC §5.6): random rapid clicks always end with
 * shown === target within 3 s of the last click. The visual half (24 cooked
 * plates screenshotted) is scripts/qa-kitchen.mjs.
 */
import { describe, expect, it } from 'vitest';
import { PROTEINS, SET_ADDON, SET_CODES } from '../data/menu';
import { seeded } from '../core/story';
import { type Beat, KitchenDirector, type PlateState } from './director';

const DT = 1 / 60;
const run = (d: KitchenDirector, seconds: number) => {
  for (let t = 0; t < seconds; t += DT) d.update(DT);
};
const start: PlateState = { protein: 'ayam', addon: null };

describe('KitchenDirector', () => {
  it('protein change: eat, pick, gepuk ×3, plate (~2.5 s)', () => {
    const beats: Beat[] = [];
    const hits: number[] = [];
    const d = new KitchenDirector(start, { beatStart: (b) => beats.push(b), gepukHit: (n) => hits.push(n) });
    d.setTarget({ protein: 'keli', addon: null });
    run(d, 2.4);
    expect(d.settled).toBe(false);
    run(d, 0.3);
    expect(d.settled).toBe(true);
    expect(beats).toEqual(['eatProtein', 'pickProtein', 'gepuk', 'plateProtein']);
    expect(hits).toEqual([1, 2, 3]);
    expect(d.shown).toEqual({ protein: 'keli', addon: null });
  });

  it('set change: eat old add-on, drop, toss, plate; Set A just eats and wipes', () => {
    const beats: Beat[] = [];
    const d = new KitchenDirector({ protein: 'ayam', addon: 'telur' }, { beatStart: (b) => beats.push(b) });
    d.setTarget({ protein: 'ayam', addon: 'paru' });
    run(d, 2);
    expect(beats).toEqual(['eatAddon', 'dropAddon', 'toss', 'plateAddon']);
    expect(d.shown.addon).toBe('paru');
    beats.length = 0;
    d.setTarget({ protein: 'ayam', addon: null });
    run(d, 1);
    expect(beats).toEqual(['eatAddon', 'wipe']);
    expect(d.settled).toBe(true);
  });

  it('present plays after cooking and fires presented once', () => {
    let presented = 0;
    const d = new KitchenDirector(start, { presented: () => presented++ });
    d.setTarget({ protein: 'talapia', addon: 'telur' });
    d.present();
    run(d, 6);
    expect(d.settled).toBe(true);
    expect(presented).toBe(1);
  });

  it('snap jumps straight to the target (off screen, rule 8)', () => {
    const d = new KitchenDirector(start);
    d.setTarget({ protein: 'keli', addon: 'cendawan' });
    run(d, 0.7);
    d.snap();
    expect(d.settled).toBe(true);
    expect(d.held).toBeNull();
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('random 50-click burst #%i settles on the last target within 3 s', (seed) => {
    const rand = seeded(seed * 977);
    const d = new KitchenDirector(start);
    let last: PlateState = start;
    for (let i = 0; i < 50; i++) {
      const protein = PROTEINS[Math.floor(rand() * 3)]!;
      const addon = SET_ADDON[SET_CODES[Math.floor(rand() * 8)]!];
      last = { protein, addon };
      d.setTarget(last);
      run(d, 0.05 + rand() * 0.35); // 50–400 ms between clicks
    }
    run(d, 3);
    expect(d.settled).toBe(true);
    expect(d.shown).toEqual(last);
  });

  it('a protein and set change together still land within 3 s', () => {
    const d = new KitchenDirector(start);
    d.setTarget({ protein: 'talapia', addon: 'inoki' });
    run(d, 3);
    expect(d.shown).toEqual({ protein: 'talapia', addon: 'inoki' });
  });

  it('a long frame carries over into the next beats (slow phones keep the 3 s promise)', () => {
    const hits: number[] = [];
    const d = new KitchenDirector(start, { gepukHit: (n) => hits.push(n) });
    d.setTarget({ protein: 'talapia', addon: 'telur' });
    d.update(4); // one 4-second frame
    expect(d.settled).toBe(true);
    expect(d.shown).toEqual({ protein: 'talapia', addon: 'telur' });
    expect(hits).toEqual([1, 2, 3]);
  });

  it('counts idle time for flourishes and resets it on input', () => {
    const d = new KitchenDirector(start);
    run(d, 21);
    expect(d.idleSeconds).toBeGreaterThan(20);
    d.setTarget({ protein: 'keli', addon: null });
    expect(d.idleSeconds).toBe(0);
  });
});
