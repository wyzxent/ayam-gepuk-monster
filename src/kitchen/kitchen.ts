/**
 * Monster Kitchen (SPEC §5): wires the Director to the 3D scene.
 *
 *   - plate slots show `shown`; held props travel along beat paths between
 *     the stall's named anchors (kuali → lesung → plate → mouth)
 *   - the Monster leans toward the action (additive on top of the story pose)
 *   - camera punch-in + shake per gepuk, pan toward the kuali while frying
 *   - FX, onomatopoeia and sounds on beats
 *
 * Active only at p = 1 with the menu on screen. Otherwise every change snaps
 * (rules 8 and 21), so coming back always shows the finished plate.
 * Reduced motion: no clips, plate swaps with a 300 ms scale cross-fade (§5.5).
 */
import gsap from 'gsap';
import { Group, type Mesh, type Object3D, Vector3 } from 'three';
import { copy } from '../copy';
import type { AssetLoader } from '../core/assets';
import { PROTEINS, SET_ADDON, SET_CODES, type AddonId, type Protein } from '../data/menu';
import type { DapurStage } from '../stages/dapur';
import type { MonsterStage } from '../stages/monster';
import { type Beat, KitchenDirector, type PlateState } from './director';
import { KitchenAnimator } from './animator';
import { KitchenFx } from './fx';
import { addonProp } from './plate';

export interface KitchenHooks {
  pop(word: string): void;
  sound(name: 'thud' | 'sizzle' | 'crunch' | 'slam'): void;
}

/** Time-based camera offsets the rig adds at K0 only (§5.3 rule 7). */
export interface KitchenCamera {
  fov: number;
  shakeX: number;
  shakeY: number;
  pan: number;
}

/** [grab, release] as fractions of each rigged clip, from the CLEANUP.md timings. */
const HOLD: Partial<Record<Beat, [number, number]>> = {
  pickProtein: [0.45, 1.01], // hand in the kuali at 0.18 / 0.4 s, carries to the lesung
  plateProtein: [0.0, 0.8], // on the plate at 0.32 / 0.4 s
  eatProtein: [0.25, 0.6], // to the mouth at 0.3 / 0.5 s
  eatAddon: [0.2, 0.6],
  dropAddon: [0.0, 0.7], // drop at 0.42 / 0.6 s
  plateAddon: [0.3, 0.85], // pour at 0.34 / 0.4 s
};

/**
 * The plate is shown ~2.6× its modelled size (≈ the Monster's body width) so
 * the nasi and lauk read from the customer's view at K0. Centred in front of
 * him (counter-local x), clear of the lesung on the left.
 */
const PLATE_SCALE = 2.6;
const PLATE_X = 0.05;
const PLATE_Z = -0.35;

const ADDONS = [...new Set(SET_CODES.map((c) => SET_ADDON[c]).filter((a): a is AddonId => a !== null))];

export class Kitchen {
  readonly director: KitchenDirector;
  readonly camera: KitchenCamera = { fov: 0, shakeX: 0, shakeY: 0, pan: 0 };
  readonly group = new Group();
  readonly fx: KitchenFx;
  active = false;
  reducedMotion = false;

  private plateProtein = new Map<Protein, Object3D>();
  private plateAddon = new Map<AddonId, Object3D>();
  private handProtein = new Map<Protein, Object3D>();
  private handAddon = new Map<AddonId, Object3D>();
  private anchors: Record<'kuali' | 'lesung' | 'plate' | 'antan', Object3D | null> = { kuali: null, lesung: null, plate: null, antan: null };
  private antanRestY = 0;
  private readonly antanRest = new Vector3();
  private timunSneak: Object3D | null = null;
  private animator: KitchenAnimator | null = null;
  private readonly hand = new Vector3();
  private plateRestY = 0;
  private ready = false;
  private punch = 0;
  private shake = 0;
  private flourish = 0;
  private nextFlourish = 12;
  private lookX = 0;
  private mouseX = 0;
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly mouth = new Vector3();

  constructor(
    loader: AssetLoader,
    private readonly dapur: DapurStage,
    private readonly monster: MonsterStage,
    fxCapacity: number,
    initial: PlateState,
    private readonly hooks: KitchenHooks,
  ) {
    this.group.name = 'kitchen';
    this.fx = new KitchenFx(fxCapacity);
    this.group.add(this.fx.points);
    this.director = new KitchenDirector(initial, {
      beatStart: (b) => this.onBeat(b),
      gepukHit: (n) => this.onHit(n),
      shownChange: () => this.syncPlate(),
    });
    addEventListener('pointermove', (e) => (this.mouseX = (e.clientX / innerWidth) * 2 - 1), { passive: true });

    dapur.slot.onReady(async (a) => {
      const slotP = a.scene.getObjectByName('slot_protein');
      const slotA = a.scene.getObjectByName('slot_addon');
      for (const k of ['kuali', 'lesung', 'plate', 'antan'] as const) this.anchors[k] = a.scene.getObjectByName(k) ?? null;
      this.antanRestY = this.anchors.antan?.position.y ?? 0;
      if (this.anchors.antan) this.antanRest.copy(this.anchors.antan.position);
      this.timunSneak = a.scene.getObjectByName('timun_sneak') ?? null;
      const plate = this.anchors.plate;
      if (plate) {
        // Keep the plate's underside on the counter top after scaling.
        const geo = (plate as Mesh).isMesh ? (plate as Mesh).geometry : null;
        geo?.computeBoundingBox();
        const bottom = plate.position.y + (geo?.boundingBox?.min.y ?? 0) * plate.scale.y;
        plate.scale.multiplyScalar(PLATE_SCALE);
        plate.position.set(PLATE_X, bottom - (geo?.boundingBox?.min.y ?? 0) * plate.scale.y, PLATE_Z);
      }
      this.plateRestY = plate?.position.y ?? 0;
      const foods = await Promise.all(PROTEINS.map((p) => loader.load(p)));
      foods.forEach((f, i) => {
        const p = PROTEINS[i]!;
        const onPlate = f.scene.clone();
        onPlate.visible = false;
        slotP?.add(onPlate);
        this.plateProtein.set(p, onPlate);
        const held = f.scene.clone();
        held.visible = false;
        this.group.add(held);
        this.handProtein.set(p, held);
      });
      for (const id of ADDONS) {
        const onPlate = addonProp(id);
        onPlate.visible = false;
        slotA?.add(onPlate);
        this.plateAddon.set(id, onPlate);
        const held = addonProp(id);
        held.visible = false;
        this.group.add(held);
        this.handAddon.set(id, held);
      }
      this.ready = true;
      this.syncPlate(true);
    });
  }

  setTarget(next: PlateState): void {
    this.director.setTarget(next);
    if (!this.active || this.reducedMotion) this.director.snap();
  }

  present(): void {
    if (this.active && !this.reducedMotion) this.director.present();
  }

  setActive(on: boolean): void {
    if (on === this.active) return;
    this.active = on;
    if (!on) this.director.snap();
  }

  /** Screen position of the plate, for the "plate flies into the tray" DOM animation. */
  plateWorld(out: Vector3): Vector3 {
    return this.anchors.plate ? this.anchors.plate.getWorldPosition(out) : out.set(0, 0, 0);
  }

  update(dt: number): void {
    if (this.active) this.director.update(dt);
    this.fx.update(dt);

    // Rigged Monster: the Kitchen owns the skeleton while active (rule 21).
    const clips = this.monster.clips;
    if (clips?.has('kitchen_idle') && !this.animator) this.animator = new KitchenAnimator(clips, this.director);
    const owns = this.active && !!this.animator;
    if (owns && this.monster.clipOwner !== 'kitchen') this.animator!.activate();
    this.monster.clipOwner = owns ? 'kitchen' : 'story';
    if (owns) {
      this.animator!.reducedMotion = this.reducedMotion;
      this.animator!.update(dt);
    }

    if (!this.ready) return;
    const d = this.director;
    const handObj = this.monster.hand;
    const rigged = !!handObj && owns;
    if (rigged) handObj!.getWorldPosition(this.hand);
    this.updateHeld(rigged);
    this.updateBody(dt);

    // Antan: rides the right hand through the gepuk clip; the stand-in pounds procedurally.
    const antan = this.anchors.antan;
    if (antan && rigged && d.beat === 'gepuk') {
      const w = Math.min(1, d.progress / 0.1, (1 - d.progress) / 0.1);
      this.a.copy(this.hand);
      this.a.y -= 0.12;
      antan.parent!.worldToLocal(this.a);
      antan.position.lerpVectors(this.antanRest, this.a, w);
    } else if (antan && rigged) {
      antan.position.copy(this.antanRest);
    } else if (antan) antan.position.y = this.antanRestY + (d.beat === 'gepuk' ? -Math.abs(Math.sin(d.progress * Math.PI * 3)) * 0.12 + 0.12 : 0);

    // sneak_timun: the right hand takes one slice at 0.5 s and eats it at 0.9 s (of 2.5 s).
    const sneak = this.animator?.sneakProgress ?? null;
    if (this.timunSneak) this.timunSneak.visible = sneak === null || sneak < 0.2;
    const plate = this.anchors.plate;
    if (plate) plate.position.y = this.plateRestY + (d.beat === 'slam' ? Math.sin(d.progress * Math.PI) * 0.12 : 0);

    // Camera: punch-in FOV −3° and a 0.15 s shake per gepuk; pan toward the kuali while frying.
    this.punch = Math.max(0, this.punch - dt * 6);
    this.shake = Math.max(0, this.shake - dt);
    const frying = d.beat === 'dropAddon' || d.beat === 'toss';
    this.camera.pan += ((frying ? 1 : 0) - this.camera.pan) * Math.min(1, dt * 4);
    this.camera.fov = -3 * this.punch;
    const s = this.shake > 0 ? (this.shake / 0.15) * 0.025 : 0;
    this.camera.shakeX = (Math.random() - 0.5) * s;
    this.camera.shakeY = (Math.random() - 0.5) * s;
  }

  // ── internals ────────────────────────────────────────────────────────────

  private onBeat(b: Beat): void {
    const w = copy.menu.onomatopoeia;
    if (b === 'eatProtein' || b === 'eatAddon') {
      this.hooks.pop(w.nyum);
      this.hooks.sound('crunch');
      this.mouthPos(this.mouth);
      this.fx.emit('crumbs', this.mouth);
    }
    if (b === 'dropAddon') {
      this.hooks.pop(w.chusss);
      this.hooks.sound('sizzle');
      this.anchorPos('kuali', this.a, 0.1);
      this.fx.emit('flame', this.a);
      this.fx.emit('oil', this.a);
    }
    if (b === 'plateProtein' || b === 'slam') {
      if (b === 'slam') this.hooks.pop(w.pap);
      this.hooks.sound('slam');
    }
  }

  private onHit(n: 1 | 2 | 3): void {
    if (n === 2) this.hooks.pop(copy.menu.onomatopoeia.gepuk);
    this.hooks.sound('thud');
    this.punch = 1;
    this.shake = 0.15;
    this.anchorPos('lesung', this.a, 0.15);
    this.fx.emit('sambal', this.a);
  }

  /** Plate slots mirror director.shown. Reduced motion: 300 ms scale cross-fade. */
  private syncPlate(instant = false): void {
    if (!this.ready) return;
    const { protein, addon } = this.director.shown;
    const swap = (map: Map<string, Object3D>, want: string | null) => {
      for (const [id, obj] of map) {
        const on = id === want;
        if (obj.visible === on) continue;
        if (instant || !this.reducedMotion) {
          obj.visible = on;
          obj.scale.setScalar(1);
        } else if (on) {
          obj.visible = true;
          gsap.fromTo(obj.scale, { x: 0.01, y: 0.01, z: 0.01 }, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'power2.out' });
        } else {
          gsap.to(obj.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => void (obj.visible = false) });
        }
      }
    };
    swap(this.plateProtein, protein);
    swap(this.plateAddon, addon);
  }

  /**
   * Held props travel along beat paths in world space. With the rigged
   * Monster they ride the `DEF-hand_R_prop` socket between the grab and
   * release moments of each clip (art/3d/CLEANUP.md timings).
   */
  private updateHeld(rigged = false): void {
    const d = this.director;
    for (const o of this.handProtein.values()) o.visible = false;
    for (const o of this.handAddon.values()) o.visible = false;
    if (!d.beat) return;
    const t = d.progress;
    let obj: Object3D | undefined;
    // Eating: the plated item itself flies to the mouth.
    if (d.beat === 'eatProtein' && d.shown.protein) {
      obj = this.handProtein.get(d.shown.protein);
      this.plateProtein.get(d.shown.protein)!.visible = false;
      this.anchorPos('plate', this.a, 0.05);
      this.mouthPos(this.b);
    } else if (d.beat === 'eatAddon' && d.shown.addon) {
      obj = this.handAddon.get(d.shown.addon);
      this.plateAddon.get(d.shown.addon)!.visible = false;
      this.anchorPos('plate', this.a, 0.05);
      this.mouthPos(this.b);
    } else if (d.held) {
      obj = d.held.kind === 'protein' ? this.handProtein.get(d.held.id) : this.handAddon.get(d.held.id);
      switch (d.beat) {
        case 'pickProtein':
          this.anchorPos('kuali', this.a, 0.15);
          this.anchorPos('lesung', this.b, 0.2);
          break;
        case 'gepuk':
          this.anchorPos('lesung', this.a, 0.13);
          this.b.copy(this.a);
          break;
        case 'plateProtein':
        case 'plateAddon':
          this.anchorPos(d.beat === 'plateProtein' ? 'lesung' : 'kuali', this.a, 0.18);
          this.anchorPos('plate', this.b, 0.03);
          break;
        case 'dropAddon':
          this.mouthPos(this.a).y -= 0.4;
          this.anchorPos('kuali', this.b, 0.08);
          break;
        case 'toss':
          this.anchorPos('kuali', this.a, 0.08);
          this.b.copy(this.a);
          break;
        default:
          return;
      }
    }
    if (!obj) return;
    obj.visible = true;
    const toPlate = d.beat === 'plateProtein' || d.beat === 'plateAddon';
    const hold = rigged ? HOLD[d.beat] : undefined;
    if (hold) {
      // source → hand (grab) … hand → destination (release), with short blends at the edges.
      const [g, r] = hold;
      const toHand = Math.min(1, Math.max(0, (t - (g - 0.08)) / 0.08));
      const fromHand = Math.min(1, Math.max(0, (t - r) / 0.08));
      obj.position.lerpVectors(this.a, this.hand, toHand);
      if (fromHand > 0) obj.position.lerp(this.b, fromHand);
      obj.rotation.y = 0;
      const eat = d.beat === 'eatProtein' || d.beat === 'eatAddon';
      const ps = eat ? lerpN(PLATE_SCALE, 1, toHand) : toPlate ? lerpN(1, PLATE_SCALE, fromHand) : 1;
      obj.scale.setScalar(eat && t > r ? 0.001 : ps);
      return;
    }
    obj.position.lerpVectors(this.a, this.b, t);
    const arcH = d.beat === 'toss' ? 0.5 : d.beat === 'gepuk' ? 0 : 0.25;
    obj.position.y += Math.sin(t * Math.PI) * arcH;
    const squash = d.beat === 'gepuk' ? 1 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.45 : 1;
    const eating = d.beat === 'eatProtein' || d.beat === 'eatAddon';
    // Leaves / lands on the plate at plate size (the plated copy is scaled with it).
    const ps = eating ? lerpN(PLATE_SCALE, 1, Math.min(1, t * 2)) : toPlate ? lerpN(1, PLATE_SCALE, t) : 1;
    const shrink = (eating ? 1 - t * 0.9 : 1) * ps;
    obj.scale.set(shrink, squash * shrink, shrink);
    obj.rotation.y = d.beat === 'toss' ? t * Math.PI * 2 : 0;
  }

  /** Additive Monster lean toward the action, idle glance, flourish, sneak_timun. */
  private updateBody(dt: number): void {
    const body = this.monster.body;
    // Real clips do the acting; the leans below are only for the stand-in capsule.
    if (!this.active || !body || this.monster.clips) return;
    const d = this.director;
    let yaw = 0;
    let pitch = 0;
    let lift = 0;
    switch (d.beat) {
      case 'pickProtein':
      case 'dropAddon':
      case 'toss':
        yaw = -0.55;
        pitch = 0.12;
        break;
      case 'gepuk':
        yaw = 0.4;
        pitch = 0.15 + Math.abs(Math.sin(d.progress * Math.PI * 3)) * 0.15;
        break;
      case 'plateProtein':
      case 'plateAddon':
      case 'wipe':
      case 'slam':
        pitch = 0.2;
        break;
      case 'eatProtein':
      case 'eatAddon':
        pitch = -0.15 * Math.sin(d.progress * Math.PI);
        break;
      case 'thumbsUp':
        lift = Math.sin(d.progress * Math.PI) * 0.05;
        break;
      default: {
        // Idle: glance at the cursor (damped), flourish every 10–15 s, sneak_timun after 20 s.
        this.lookX += (this.mouseX * 0.25 - this.lookX) * Math.min(1, dt * 3);
        yaw = this.reducedMotion ? 0 : this.lookX;
        if (!this.reducedMotion && d.idleSeconds > this.nextFlourish) {
          this.flourish = 1;
          this.nextFlourish = d.idleSeconds + 10 + Math.random() * 5;
        }
        if (!this.reducedMotion && d.idleSeconds > 20 && d.idleSeconds % 30 < 2.5) {
          const k = (d.idleSeconds % 30) / 2.5;
          pitch = Math.sin(k * Math.PI) * 0.2;
          yaw = Math.sin(k * Math.PI * 4) * 0.35; // guilty look-around
        }
      }
    }
    this.flourish = Math.max(0, this.flourish - dt);
    body.rotation.y += yaw;
    body.rotation.x += pitch;
    body.position.y += lift + Math.sin(this.flourish * Math.PI) * 0.04;
    body.scale.multiplyScalar(1 + Math.sin(this.flourish * Math.PI) * 0.05);
  }

  private anchorPos(name: 'kuali' | 'lesung' | 'plate', out: Vector3, up: number): Vector3 {
    const o = this.anchors[name];
    if (o) o.getWorldPosition(out);
    else this.dapur.group.getWorldPosition(out);
    out.y += up;
    return out;
  }

  private mouthPos(out: Vector3): Vector3 {
    const p = this.monster.pose;
    return out.set(Math.sin(p.yaw) * 0.55, 1.72, Math.cos(p.yaw) * 0.55).add(p.position);
  }
}

const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
