/**
 * Small rooster (scenes 1–2). Visible below 320vh only, swapped for the
 * Monster inside full smoke cover (§4.2 rule 19).
 *
 * With models/rooster.glb + anims/story.glb, the clips sleep → wake →
 * peck_chili → shudder are scrubbed by p (rule 15, stages/storyClips.ts).
 * The stand-in capsule instead gets simple root poses, also pure of vh.
 */
import { Group, type Mesh, type MeshStandardMaterial } from 'three';
import { type AssetLoader, AssetSlot } from '../core/assets';
import { ClipSet } from '../core/clips';
import { ROOSTER_SEGMENTS, scheduleClips } from './storyClips';
import { lerp, range, ramp, smooth, toVh } from '../core/story';
import { ROOSTER_POS } from '../world/layout';
import type { Stage } from './stage';

export class RoosterStage implements Stage {
  readonly name = 'rooster';
  readonly group = new Group();
  readonly range = range(0, 320);
  private readonly slot: AssetSlot;
  private eyes: MeshStandardMaterial | null = null;
  private clips: ClipSet | null = null;

  constructor(loader: AssetLoader) {
    this.group.name = 'rooster';
    this.group.position.copy(ROOSTER_POS);
    this.slot = new AssetSlot(loader, 'rooster');
    this.group.add(this.slot);
    this.slot.onReady((a) => {
      const eye = a.scene.getObjectByName('eyes')?.children[0] as Mesh | undefined;
      this.eyes = (eye?.material as MeshStandardMaterial | undefined) ?? null;
      if (a.source === 'glb') {
        void loader.load('storyAnims').then((anims) => {
          const set = new ClipSet(a.scene, anims.animations);
          if (set.names.length) this.clips = set;
        });
      }
    });
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    // Eyes emissive 0 → 1 (red) during the shudder (§3.1 scene 2).
    if (this.eyes) this.eyes.emissiveIntensity = smooth(vh, 260, 305) * 3;

    if (this.clips) {
      this.clips.begin();
      scheduleClips(this.clips, ROOSTER_SEGMENTS, vh, { t, walkPhase: 0 });
      this.clips.apply();
      return;
    }
    if (this.slot.asset?.source !== 'stand-in') return;
    const body = this.slot;

    // Asleep (crouched, breathing) → wakes 170–220vh.
    const awake = smooth(vh, 170, 220);
    const breathe = Math.sin(t * 1.6) * 0.02 * (1 - awake * 0.5);
    body.scale.set(1, lerp(0.82, 1, awake) + breathe, 1);

    // Looks at the chilli plant, then follows it as it rolls in (200–235vh).
    const look = smooth(vh, 180, 205) * (1 - smooth(vh, 205, 235));
    // Two pecks 220–250vh, then the shudder 260–310vh: curves and noise of vh, never time (rule 20).
    const peck = Math.max(0, Math.sin(ramp(vh, 220, 250) * Math.PI * 4)) * 0.5;
    const shudder = smooth(vh, 260, 280);
    body.rotation.set(
      peck,
      look * 0.9 + Math.sin(vh * 5.3) * shudder * 0.12,
      Math.sin(vh * 7.1) * shudder * 0.1,
    );
  }
}
