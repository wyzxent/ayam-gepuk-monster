/**
 * The Monster (scene 2 onward). Appears at 320vh inside full smoke cover,
 * roars, flexes, walks the lorong to the stall, and stands at K0 for the
 * kitchen (§3.1, §4.2 rules 16, 19, 21).
 *
 * Position and heading come from world/layout.monsterPoseAt(vh), the same
 * function the camera follows, so the camera never lerp-chases.
 *
 * With models/monster.glb + anims/story.glb the story clips are scrubbed by p
 * (rule 15, stages/storyClips.ts); the walk clip's time comes from distance
 * (rule 16). From p = 1 the Kitchen takes the skeleton (`clipOwner`, rule 21)
 * and plays kitchen.glb clips by beat. The stand-in capsule instead bobs once
 * per step from the same walk phase.
 */
import { Group, type Mesh, type MeshStandardMaterial, type Object3D, PointLight } from 'three';
import { type AssetLoader, AssetSlot } from '../core/assets';
import { ClipSet } from '../core/clips';
import { MONSTER_SEGMENTS, scheduleClips } from './storyClips';
import { lerp, range, smooth, toVh } from '../core/story';
import { makeMonsterPose, monsterPoseAt } from '../world/layout';
import type { Stage } from './stage';

export class MonsterStage implements Stage {
  readonly name = 'monster';
  readonly group = new Group();
  /** Rule 19: shown from 320vh, through the kitchen. */
  readonly range = range(320);
  readonly pose = makeMonsterPose();
  /** The model root. Story poses and kitchen leans are applied here, on top of the group's path pose. */
  readonly body: AssetSlot;
  private eyes: MeshStandardMaterial | null = null;
  /** Story + kitchen clips on the real skeleton; null for the stand-in. */
  clips: ClipSet | null = null;
  /** Who poses the skeleton this frame: the story timeline, or the Kitchen (rule 21). */
  clipOwner: 'story' | 'kitchen' = 'story';
  /** Prop socket on the right hand (`DEF-hand_R_prop`), when the rigged model is in. */
  hand: Object3D | null = null;

  constructor(loader: AssetLoader) {
    this.group.name = 'monster';
    this.body = new AssetSlot(loader, 'monster');
    this.group.add(this.body);
    this.body.onReady((a) => {
      const eye = a.scene.getObjectByName('eyes')?.children[0] as Mesh | undefined;
      this.eyes = (eye?.material as MeshStandardMaterial | undefined) ?? null;
      if (a.source !== 'glb') return;
      this.hand = a.scene.getObjectByName('DEF-hand_R_prop') ?? null;
      void loader.load('storyAnims').then((story) => {
        const set = new ClipSet(a.scene, story.animations);
        if (!set.names.length) return;
        this.clips = set;
        void loader.load('kitchenAnims').then((k) => set.add(k.animations));
      });
    });
    // Warm rim light so it always reads against the night (§10). Rides with the Monster.
    const rim = new PointLight(0xff8a3a, 14, 7, 1.5);
    rim.position.set(-1.4, 2.6, -1.6);
    this.group.add(rim);
  }

  update(p: number, t: number): void {
    const vh = toVh(p);
    monsterPoseAt(vh, this.pose);
    this.group.position.copy(this.pose.position);
    this.group.rotation.y = this.pose.yaw;
    if (this.eyes) this.eyes.emissiveIntensity = 3 + Math.sin(t * 2.3) * 0.3;

    // Reset every frame: everything below (and the kitchen's additive lean) is applied fresh.
    const body = this.body;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    body.scale.setScalar(1);
    if (this.clips) {
      if (this.clipOwner === 'story') {
        this.clips.begin();
        scheduleClips(this.clips, MONSTER_SEGMENTS, vh, { t, walkPhase: this.pose.phase });
        this.clips.apply();
      }
      return;
    }
    if (body.asset?.source !== 'stand-in') return;
    // Emerges hunched, rises into the roar (330–380vh), flexes (380–420vh).
    const rise = smooth(vh, 320, 360);
    const roar = smooth(vh, 335, 350) * (1 - smooth(vh, 365, 380));
    const flex = smooth(vh, 380, 400) * (1 - smooth(vh, 405, 425));
    const walking = smooth(vh, 430, 445) * (1 - smooth(vh, 740, 765));
    const stride = Math.sin(this.pose.phase * Math.PI * 2);
    const breathe = Math.sin(t * 1.3) * 0.012;
    body.position.y = walking * Math.abs(stride) * 0.07;
    body.scale.setScalar(lerp(0.88, 1, rise) + flex * 0.06 + breathe);
    body.rotation.set(lerp(0.25, 0, rise) - roar * 0.3, 0, walking * stride * 0.05);
  }
}
