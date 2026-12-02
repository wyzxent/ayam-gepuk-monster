/**
 * Transformation effects (scene 2). M1 stand-in: the red-orange smoke burst
 * as a veil sphere that fully covers the frame 310–330vh (A6), then thins
 * to 0.3 and clears. The analytic GPU smoke, steam jets and embers replace it
 * in M2; the uBurst curve stays.
 */
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { keyed, range, ramp, toVh } from '../core/story';
import type { Stage } from './stage';

export class TransformFxStage implements Stage {
  readonly name = 'transformFx';
  readonly group = new Group();
  readonly range = range(300, 420);
  private readonly smoke: Mesh;
  private readonly smokeMat: MeshBasicMaterial;
  private readonly flash: MeshBasicMaterial;

  constructor() {
    this.group.name = 'transformFx';
    this.smokeMat = new MeshBasicMaterial({
      color: 0xd2401c,
      transparent: true,
      opacity: 0,
      side: DoubleSide,
      depthWrite: false,
      fog: false,
    });
    this.smoke = new Mesh(new SphereGeometry(1, 32, 16), this.smokeMat);
    this.smoke.position.set(0, 1, 0);
    this.smoke.renderOrder = 10;
    this.group.add(this.smoke);

    // One soft flash (§8.4: < 3 flashes/s, under the red-flash threshold).
    this.flash = new MeshBasicMaterial({
      color: 0xffd9a0,
      transparent: true,
      opacity: 0,
      side: DoubleSide,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
      fog: false,
    });
    const f = new Mesh(new SphereGeometry(0.5, 16, 8), this.flash);
    f.position.set(0, 0.7, 0);
    f.renderOrder = 11;
    this.group.add(f);
  }

  update(p: number): void {
    const vh = toVh(p);
    // uBurst: 0 → 1 over 308–320, full cover to 330, clears to 0.3 by 380, gone by 418.
    this.smokeMat.opacity = keyed(vh, [
      [308, 0],
      [320, 1],
      [330, 1],
      [380, 0.3],
      [418, 0],
    ]);
    // Grows so the camera (pulling back to ~6 m) stays inside it.
    this.smoke.scale.setScalar(2.5 + ramp(vh, 310, 400) * 6.5);
    this.flash.opacity = keyed(vh, [
      [308, 0],
      [314, 0.5],
      [324, 0],
    ]);
  }
}
