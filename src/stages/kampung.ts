/**
 * Kampung set dressing: houses, trees, fence (scenes 1 and 3). The geometry
 * is the `kampung` asset (stand-in until models/kampung.glb exists); the warm
 * practical lights are code.
 */
import { Group, PointLight } from 'three';
import { type AssetLoader, AssetSlot } from '../core/assets';
import { range } from '../core/story';
import type { Stage } from './stage';

export class KampungStage implements Stage {
  readonly name = 'kampung';
  readonly group = new Group();
  /** Hero through the stomp; gone once the stall fills the frame. */
  readonly range = range(0, 760);
  private readonly pelita: PointLight[] = [];

  constructor(loader: AssetLoader) {
    this.group.name = 'kampung';
    this.group.add(new AssetSlot(loader, 'kampung'));

    // Pelita on the stairs of the hero house, and a couple along the lorong.
    for (const [x, y, z] of [
      [-6.6, 1.2, -7.2],
      [3.8, 1.2, -18.5],
      [-4.2, 1.2, -44],
    ] as const) {
      const l = new PointLight(0xff9a3a, 6, 12, 1.6);
      l.position.set(x, y, z);
      this.pelita.push(l);
      this.group.add(l);
    }
  }

  update(_p: number, t: number): void {
    // Idle flame flicker (t only). Footfall flicker from p joins in M3.
    for (let i = 0; i < this.pelita.length; i++) {
      this.pelita[i]!.intensity = 6 + Math.sin(t * 9 + i * 2.1) * 0.5 + Math.sin(t * 23 + i) * 0.3;
    }
  }
}
