/**
 * Stand-in geometry, used by the asset loader when a GLB is not in
 * public/models/ yet. Capsules for the characters, boxes for buildings.
 *
 * Each factory builds to the same contract as the real model will
 * (see core/assets.ts): metres, base at y = 0, facing +Z, same node names.
 * Characters get a beak cone so facing is obvious while blocking out.
 */
import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
} from 'three';
import { seeded } from '../core/story';
import { MONSTER_HEIGHT, ROOSTER_HEIGHT } from './layout';

/** §10 palette plus a few neutral block-out tones. */
export const PALETTE = {
  arang: 0x0e0b0a,
  night: 0x0f1a2b,
  comb: 0xd7261e,
  sambal: 0xe43a1f,
  berapi: 0xff7a1a,
  yellow: 0xffc21a,
  nasi: 0xf6f1e7,
  wood: 0x6b4a2f,
  woodDark: 0x3f2a1a,
  zinc: 0x7d8790,
  leaf: 0x2f5a2a,
  brick: 0x8a3b24,
  stone: 0x6c6a66,
  fried: 0xa8642a,
  window: 0xffb35a,
} as const;

const mats = new Map<string, MeshStandardMaterial>();
function mat(color: number, opts: { emissive?: number; emissiveIntensity?: number; roughness?: number; key?: string } = {}) {
  const key = opts.key ?? `${color}-${opts.emissive ?? 0}-${opts.emissiveIntensity ?? 0}-${opts.roughness ?? 0.8}`;
  let m = mats.get(key);
  if (!m) {
    m = new MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.8,
      metalness: 0,
      emissive: new Color(opts.emissive ?? 0x000000),
      emissiveIntensity: opts.emissiveIntensity ?? 1,
    });
    mats.set(key, m);
  }
  return m;
}

function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, name = ''): Mesh {
  const m = new Mesh(new BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.name = name;
  return m;
}

/** A capsule whose bottom sits at y = 0 and whose total height is `height`. */
function capsule(radius: number, height: number, color: number, name: string): Mesh {
  const m = new Mesh(new CapsuleGeometry(radius, height - 2 * radius, 8, 20), mat(color, { roughness: 0.6 }));
  m.position.y = height / 2;
  m.name = name;
  return m;
}

function beak(radius: number, length: number, y: number, z: number): Mesh {
  const m = new Mesh(new ConeGeometry(radius, length, 12), mat(PALETTE.yellow));
  m.rotation.x = Math.PI / 2; // point +Z
  m.position.set(0, y, z + length / 2);
  m.name = 'beak';
  return m;
}

/** Eyes share one material per character so a stage can drive its emissive (uGlow). */
function eyes(spread: number, y: number, z: number, r: number, key: string): Group {
  const g = new Group();
  g.name = 'eyes';
  const m = mat(0x220000, { emissive: PALETTE.sambal, emissiveIntensity: 0, key });
  for (const sx of [-1, 1]) {
    const e = new Mesh(new SphereGeometry(r, 10, 8), m);
    e.position.set(sx * spread, y, z);
    g.add(e);
  }
  return g;
}

// ── Characters ──────────────────────────────────────────────────────────────

export function rooster(): Object3D {
  const g = new Group();
  g.name = 'rooster';
  const h = ROOSTER_HEIGHT;
  const r = 0.15;
  g.add(capsule(r, h - 0.04, PALETTE.nasi, 'body'));
  const comb = box(0.035, 0.07, 0.1, PALETTE.comb, 0, h - 0.02, 0.02, 'comb');
  g.add(comb);
  g.add(beak(0.028, 0.07, h * 0.72, r * 0.85));
  g.add(eyes(0.06, h * 0.78, r * 0.82, 0.014, 'rooster-eyes'));
  return g;
}

export function monster(): Object3D {
  const g = new Group();
  g.name = 'monster';
  const h = MONSTER_HEIGHT;
  const r = 0.55;
  g.add(capsule(r, h, PALETTE.nasi, 'body'));

  const vest = new Mesh(
    new CylinderGeometry(r + 0.03, r + 0.06, 0.8, 20, 1, true),
    new MeshStandardMaterial({ color: PALETTE.berapi, roughness: 0.7, side: DoubleSide }),
  );
  vest.position.y = 1.05;
  vest.name = 'vest';
  g.add(vest);

  for (const sx of [-1, 1]) {
    const arm = capsule(0.17, 1.0, PALETTE.nasi, sx < 0 ? 'arm_R' : 'arm_L');
    arm.position.set(sx * (r + 0.2), 0.75, 0.05);
    arm.rotation.z = sx * 0.18;
    g.add(arm);
  }

  const combGroup = new Group();
  combGroup.name = 'comb';
  for (let i = 0; i < 3; i++) {
    const spike = box(0.08, 0.22 - i * 0.04, 0.12, PALETTE.comb, 0, h + 0.05 - i * 0.03, 0.12 - i * 0.16);
    combGroup.add(spike);
  }
  g.add(combGroup);
  g.add(beak(0.11, 0.22, h * 0.78, r * 0.86));
  g.add(eyes(0.2, h * 0.86, r * 0.8, 0.055, 'monster-eyes'));
  return g;
}

// ── Reban (coop) ────────────────────────────────────────────────────────────

/**
 * Coop on stilts, 2.4 × 1.6 m, floor at REBAN_FLOOR_Y. Walls and roof are
 * separate planks under the `planks` node so the debris stage can launch
 * each one (§4.2 rule 18). The chilli plant sits beside it; `chili` is the
 * glowing cili padi.
 */
export function reban(): Object3D {
  const g = new Group();
  g.name = 'reban';
  const W = 2.4;
  const D = 1.6;
  const floorY = 0.4;
  const wallH = 1.1;
  const t = 0.04;

  for (const [x, z] of [
    [-W / 2 + 0.06, -D / 2 + 0.06],
    [W / 2 - 0.06, -D / 2 + 0.06],
    [-W / 2 + 0.06, D / 2 - 0.06],
    [W / 2 - 0.06, D / 2 - 0.06],
  ] as const) {
    g.add(box(0.08, floorY, 0.08, PALETTE.woodDark, x, floorY / 2, z, 'stilt'));
  }
  const planks = new Group();
  planks.name = 'planks';
  planks.add(box(W, 0.06, D, PALETTE.woodDark, 0, floorY, 0, 'floor'));
  const rand = seeded(7);
  const tone = () => (rand() < 0.5 ? PALETTE.wood : PALETTE.woodDark);
  const y = floorY + wallH / 2 + 0.03;

  // Back wall: vertical planks.
  for (let i = 0; i < 6; i++) {
    planks.add(box(W / 6 - 0.01, wallH, t, tone(), -W / 2 + W / 12 + (i * W) / 6, y, -D / 2 + t / 2));
  }
  // Side walls.
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      planks.add(box(t, wallH, D / 4 - 0.01, tone(), sx * (W / 2 - t / 2), y, -D / 2 + D / 8 + (i * D) / 4));
    }
  }
  // Front frame: top and bottom rails, two corner uprights, chicken wire with a gap in
  // the middle that the camera pushes through (§3.1 1→2).
  const frontZ = D / 2 - t / 2;
  planks.add(box(W, 0.1, t, PALETTE.wood, 0, floorY + 0.08, frontZ));
  planks.add(box(W, 0.1, t, PALETTE.wood, 0, floorY + wallH - 0.02, frontZ));
  for (const x of [-W / 2 + 0.04, W / 2 - 0.04]) planks.add(box(0.07, wallH, t, PALETTE.wood, x, y, frontZ));
  const wire = new MeshStandardMaterial({ color: 0x9aa4ad, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) {
    const panel = new Mesh(new BoxGeometry(W / 2 - 0.3, wallH - 0.12, 0.005), wire);
    panel.position.set(sx * (W / 4 + 0.11), y, frontZ + 0.01);
    panel.name = 'wire';
    planks.add(panel);
  }
  // Zinc roof, sloping back, in four sheets.
  for (let i = 0; i < 4; i++) {
    const sheet = box(W / 4 + 0.04, 0.025, D + 0.4, PALETTE.zinc, -W / 2 + W / 8 + (i * W) / 4, floorY + wallH + 0.2, 0);
    sheet.rotation.x = -0.18;
    planks.add(sheet);
  }
  g.add(planks);

  // Chilli plant beside the reban, front right.
  const plant = new Group();
  plant.name = 'chili_plant';
  plant.position.set(1.65, 0, 1.0);
  plant.add(box(0.03, 0.45, 0.03, PALETTE.leaf, 0, 0.225, 0));
  for (let i = 0; i < 5; i++) {
    const leaf = box(0.16, 0.02, 0.07, PALETTE.leaf, 0, 0.18 + i * 0.06, 0);
    leaf.rotation.y = i * 1.3;
    leaf.position.x = Math.cos(i * 1.3) * 0.06;
    leaf.position.z = -Math.sin(i * 1.3) * 0.06;
    plant.add(leaf);
  }
  g.add(plant);

  const chili = new Mesh(
    new CapsuleGeometry(0.018, 0.06, 4, 10),
    new MeshStandardMaterial({ color: PALETTE.sambal, emissive: new Color(PALETTE.berapi), emissiveIntensity: 0.2, roughness: 0.4 }),
  );
  chili.name = 'chili';
  chili.rotation.z = 0.5;
  chili.position.set(1.62, 0.36, 1.04);
  g.add(chili);
  return g;
}

// ── Kampung ─────────────────────────────────────────────────────────────────

/** Stilt house block-out: body, gable roof, lit windows, stairs. Faces +Z. */
function house(w: number, d: number, wallColor: number): Group {
  const g = new Group();
  g.name = 'rumah';
  const stilt = 0.9;
  const h = 2.6;
  for (const [x, z] of [
    [-w / 2 + 0.15, -d / 2 + 0.15],
    [w / 2 - 0.15, -d / 2 + 0.15],
    [-w / 2 + 0.15, d / 2 - 0.15],
    [w / 2 - 0.15, d / 2 - 0.15],
  ] as const) {
    g.add(box(0.2, stilt, 0.2, PALETTE.woodDark, x, stilt / 2, z));
  }
  g.add(box(w, h, d, wallColor, 0, stilt + h / 2, 0, 'walls'));
  // Gable roof from two tilted slabs.
  const span = d / 2 / Math.cos(0.5) + 0.3;
  for (const sz of [-1, 1]) {
    const slab = box(w + 0.6, 0.08, span, PALETTE.zinc, 0, stilt + h + 0.55, (sz * d) / 4);
    slab.rotation.x = sz * 0.5;
    g.add(slab);
  }
  // Lit louvred windows (emissive, so they read without a light each).
  const win = mat(0x2a1a0c, { emissive: PALETTE.window, emissiveIntensity: 1.4, key: 'window' });
  for (const x of [-w / 4, w / 4]) {
    const m = new Mesh(new BoxGeometry(0.7, 0.9, 0.04), win);
    m.position.set(x, stilt + h * 0.55, d / 2 + 0.02);
    m.name = 'window';
    g.add(m);
  }
  // Concrete stairs.
  for (let i = 0; i < 4; i++) {
    g.add(box(1.0, 0.22, 0.32, PALETTE.stone, 0, 0.11 + i * 0.22, d / 2 + 1.1 - i * 0.3));
  }
  return g;
}

function coconut(height: number): Group {
  const g = new Group();
  g.name = 'pokok_kelapa';
  const trunk = new Mesh(new CylinderGeometry(0.12, 0.2, height, 8), mat(PALETTE.woodDark));
  trunk.position.y = height / 2;
  trunk.rotation.z = 0.06;
  g.add(trunk);
  for (let i = 0; i < 7; i++) {
    const frond = box(2.2, 0.04, 0.35, PALETTE.leaf, 0, height, 0);
    frond.rotation.y = (i / 7) * Math.PI * 2;
    frond.rotation.z = -0.35;
    frond.position.x = Math.cos((i / 7) * Math.PI * 2) * 0.9;
    frond.position.z = -Math.sin((i / 7) * Math.PI * 2) * 0.9;
    g.add(frond);
  }
  return g;
}

function banana(): Group {
  const g = new Group();
  g.name = 'pokok_pisang';
  const trunk = new Mesh(new CylinderGeometry(0.12, 0.15, 2.0, 8), mat(0x4d6b3a));
  trunk.position.y = 1.0;
  g.add(trunk);
  for (let i = 0; i < 5; i++) {
    const leaf = box(1.6, 0.03, 0.5, 0x3f7a35, 0, 2.1, 0);
    leaf.rotation.y = (i / 5) * Math.PI * 2;
    leaf.rotation.z = -0.5;
    leaf.position.x = Math.cos((i / 5) * Math.PI * 2) * 0.6;
    leaf.position.z = -Math.sin((i / 5) * Math.PI * 2) * 0.6;
    g.add(leaf);
  }
  return g;
}

/** Houses, trees and the bamboo fence along the lorong (ground + path are code, in the night stage). */
export function kampung(): Object3D {
  const g = new Group();
  g.name = 'kampung';
  const houses: Array<[number, number, number, number, number]> = [
    // x, z, yaw, width, depth
    [-7.5, -10.5, 0.25, 6, 5], // hero house: back far enough for the 470–500vh behind-left camera
    [6.5, -17, -1.2, 5.5, 4.5],
    [-14.5, -27, 1.2, 6, 5], // left of the lorong: clear of the side-tracking camera (~5.5 m left)
    [5.5, -34, -1.4, 5, 4.5],
    [-11, -47, 1.0, 6, 5],
  ];
  const tones = [0x8a6a48, 0x7a8a6a, 0x9a7a58, 0x6f7f8f, 0x8f6f55];
  houses.forEach(([x, z, yaw, w, d], i) => {
    const h = house(w, d, tones[i % tones.length]!);
    h.position.set(x, 0, z);
    h.rotation.y = yaw;
    g.add(h);
  });

  const rand = seeded(42);
  const treeSpots: Array<[number, number]> = [
    [-3.5, -3], [4, -5], [-12, -6], [9, -9], [-2, -18], [10, -24], [-14, -18],
    [-15, -35], [8, -40], [-16, -41], [9, -52], [-3, -54], [7, -66], [-4, -66],
  ];
  treeSpots.forEach(([x, z], i) => {
    const t = i % 3 === 2 ? banana() : coconut(7 + rand() * 4);
    t.position.set(x, 0, z);
    t.rotation.y = rand() * Math.PI * 2;
    g.add(t);
  });

  // Pagar buluh (bamboo fence) behind the reban.
  const fence = new Group();
  fence.name = 'pagar_buluh';
  for (let i = 0; i < 28; i++) {
    fence.add(box(0.07, 1.1 + rand() * 0.2, 0.07, 0x9c8a4a, -7 + i * 0.5, 0.6, -3.2));
  }
  fence.add(box(14, 0.05, 0.05, 0x9c8a4a, -0.25, 0.9, -3.2));
  g.add(fence);
  return g;
}

// ── Dapur (stall) ───────────────────────────────────────────────────────────

/**
 * The stall, authored around its own origin = centre of the counter front
 * edge (placed at DAPUR_POS). The Monster stands behind the counter at
 * z ≈ −1.4. `slot_protein` is where the plated protein sits; `fire` is the
 * stove fire anchor.
 */
export function dapur(): Object3D {
  const g = new Group();
  g.name = 'dapur';

  // Counter.
  g.add(box(2.6, 1.0, 0.7, PALETTE.wood, 0, 0.5, -0.35, 'counter'));
  g.add(box(2.7, 0.05, 0.8, PALETTE.woodDark, 0, 1.02, -0.35, 'counter_top'));

  // Brick stove (dapur kayu) with the giant kuali, to the Monster's right.
  const stove = box(1.3, 0.85, 1.1, PALETTE.brick, -1.9, 0.425, -1.6, 'stove');
  g.add(stove);
  const kuali = new Mesh(
    new SphereGeometry(0.6, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.6, side: DoubleSide }),
  );
  kuali.scale.y = 0.45;
  kuali.position.set(-1.9, 1.12, -1.6);
  kuali.name = 'kuali';
  g.add(kuali);
  const fire = new Group();
  fire.name = 'fire';
  fire.position.set(-1.9, 0.45, -1.0);
  g.add(fire);

  // Lesung batu + antan on the counter, right side of frame.
  const lesung = new Mesh(new CylinderGeometry(0.22, 0.18, 0.22, 16), mat(PALETTE.stone));
  lesung.position.set(0.85, 1.15, -0.35);
  lesung.name = 'lesung';
  g.add(lesung);
  const antan = new Mesh(new CylinderGeometry(0.05, 0.06, 0.5, 10), mat(PALETTE.stone));
  antan.position.set(0.95, 1.4, -0.3);
  antan.rotation.z = -0.4;
  antan.name = 'antan';
  g.add(antan);

  // Plate with the base food, and the protein slot.
  const plate = new Mesh(new CylinderGeometry(0.16, 0.13, 0.025, 24), mat(PALETTE.nasi, { roughness: 0.3 }));
  plate.position.set(-0.15, 1.06, -0.3);
  plate.name = 'plate';
  g.add(plate);
  const nasi = new Mesh(new SphereGeometry(0.055, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(PALETTE.nasi));
  nasi.position.set(-0.07, 0.012, -0.03);
  nasi.name = 'slot_nasi';
  plate.add(nasi);
  const sambal = box(0.05, 0.015, 0.05, PALETTE.sambal, 0.05, 0.02, -0.06, 'slot_sambal');
  plate.add(sambal);
  for (let i = 0; i < 3; i++) {
    const timun = new Mesh(new CylinderGeometry(0.018, 0.018, 0.006, 12), mat(0x9fd47a));
    timun.position.set(-0.1 + i * 0.022, 0.016, 0.06 - i * 0.012);
    timun.rotation.z = 0.3;
    timun.name = i === 0 ? 'timun_sneak' : 'slot_timun';
    plate.add(timun);
  }
  plate.add(box(0.05, 0.012, 0.04, 0xdfe8c8, -0.1, 0.016, -0.03, 'slot_kobis'));
  const slot = new Group();
  slot.name = 'slot_protein';
  slot.position.set(0.03, 0.013, 0.05);
  plate.add(slot);
  const slotAddon = new Group();
  slotAddon.name = 'slot_addon';
  slotAddon.position.set(0.09, 0.013, -0.04);
  plate.add(slotAddon);

  // Zinc roof on four posts, and the signboard (real logo texture later, §9.8 #13).
  for (const [x, z] of [[-3, 0.3], [3, 0.3], [-3, -2.8], [3, -2.8]] as const) {
    g.add(box(0.12, 3.0, 0.12, PALETTE.woodDark, x, 1.5, z));
  }
  const roof = box(6.6, 0.06, 3.8, PALETTE.zinc, 0, 3.05, -1.25, 'roof');
  roof.rotation.x = 0.08;
  g.add(roof);
  const sign = new Mesh(
    new BoxGeometry(2.8, 0.7, 0.08),
    new MeshStandardMaterial({ color: 0x1a0d08, emissive: new Color(PALETTE.berapi), emissiveIntensity: 0.6 }),
  );
  sign.position.set(0, 2.6, 0.32);
  sign.name = 'sign';
  g.add(sign);

  // Baskets.
  for (const x of [1.9, 2.4]) {
    const b = new Mesh(new CylinderGeometry(0.25, 0.2, 0.35, 12), mat(0x9a7a3a));
    b.position.set(x, 0.175, -0.9);
    g.add(b);
  }
  return g;
}

// ── Proteins (§9.10, real-world sizes from §9.10 step 6) ────────────────────

function food(length: number, width: number, height: number, color: number, name: string): Object3D {
  const m = new Mesh(new SphereGeometry(0.5, 16, 10), mat(color, { roughness: 0.6 }));
  m.scale.set(width, height, length);
  m.position.y = height / 2;
  const g = new Group();
  g.name = name;
  g.add(m);
  // Sambal on top.
  const s = new Mesh(new SphereGeometry(0.5, 10, 6), mat(PALETTE.sambal));
  s.scale.set(width * 0.5, height * 0.4, length * 0.4);
  s.position.y = height * 0.85;
  g.add(s);
  return g;
}

export const ayam = (): Object3D => food(0.12, 0.1, 0.035, PALETTE.fried, 'ayam');
export const talapia = (): Object3D => food(0.25, 0.1, 0.05, 0x8a5a2a, 'talapia');
export const keli = (): Object3D => food(0.3, 0.07, 0.045, 0x5a3a1f, 'keli');
