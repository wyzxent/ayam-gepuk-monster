/**
 * Dapur Monster: the outdoor kitchen (scene 4 and kitchen mode). Geometry is
 * the `dapur` asset; fire and lights are code (§9.8 #14). The plate and the
 * food on it belong to the Kitchen (src/kitchen/kitchen.ts).
 */
import { AdditiveBlending, ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SRGBColorSpace, TextureLoader } from 'three';
import { type AssetLoader, AssetSlot } from '../core/assets';
import { range, smooth, toVh } from '../core/story';
import { DAPUR_POS } from '../world/layout';
import type { Stage } from './stage';

export class DapurStage implements Stage {
  readonly name = 'dapur';
  readonly group = new Group();
  /** Comes into view during the 3→4 transition (§3.1), stays for the kitchen. */
  readonly range = range(660);
  readonly slot: AssetSlot;
  private readonly fireLight: PointLight;
  private readonly flames: Mesh[] = [];
  private readonly flameMat: MeshBasicMaterial;

  constructor(loader: AssetLoader) {
    this.group.name = 'dapur';
    this.group.position.copy(DAPUR_POS);
    const slot = (this.slot = new AssetSlot(loader, 'dapur'));
    this.group.add(slot);

    this.flameMat = new MeshBasicMaterial({
      color: 0xff7a1a,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 3; i++) {
      const f = new Mesh(new ConeGeometry(0.16 - i * 0.03, 0.5, 8, 1, true), this.flameMat);
      f.position.set((i - 1) * 0.18, 0.2, 0);
      this.flames.push(f);
    }
    this.fireLight = new PointLight(0xff7a1a, 0, 9, 1.6);
    this.fireLight.position.set(0, 0.5, 0.3);

    slot.onReady((a) => {
      const anchor = a.scene.getObjectByName('fire') ?? slot;
      for (const f of this.flames) anchor.add(f);
      anchor.add(this.fireLight);

      // Signboard with the real logo, glowing (§3.1 3→4, §9.8 #13). Works on the stand-in
      // and on dapur.glb as long as it has a `sign` node facing +Z.
      const sign = a.scene.getObjectByName('sign');
      if (sign) {
        new TextureLoader().load(`${import.meta.env.BASE_URL}brand/logo-sign.webp`, (tex) => {
          tex.colorSpace = SRGBColorSpace;
          const logo = new Mesh(
            new PlaneGeometry(0.68, 0.68),
            new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
          );
          logo.position.set(0, 0, 0.045);
          logo.name = 'sign_logo';
          sign.add(logo);
        });
      }
    });

    // String lights under the zinc roof.
    const string = new PointLight(0xffc27a, 10, 10, 1.6);
    string.position.set(0, 2.8, -0.4);
    this.group.add(string);
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    // uFire 0 → 1 as the Monster lights the dapur kayu (790–820vh).
    const fire = smooth(vh, 790, 820);
    const flicker = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29 + 1) * 0.05;
    this.fireLight.intensity = fire * 12 * flicker;
    this.flameMat.opacity = fire * 0.85;
    for (let i = 0; i < this.flames.length; i++) {
      const f = this.flames[i]!;
      f.scale.set(1, Math.max(0.001, fire * (1 + Math.sin(t * (9 + i * 3) + i) * 0.15)), 1);
    }
  }
}
