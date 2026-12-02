/**
 * Progressive, scene-ahead asset loader (SPEC §2, §7.4).
 *
 * Each asset key maps to a GLB under public/models/. If the file is missing,
 * is not a real glTF binary, or fails to parse, the loader returns a code-built
 * stand-in with the same contract instead. Swapping in the real models from
 * §9.10 is therefore a file drop, not a code change:
 *
 *   public/models/monster.glb   → replaces the Monster capsule on next load
 *
 * Contract every model (real or stand-in) must meet — see public/models/README.md:
 *   - metres, Y up, feet/base at y = 0, centred on the origin in X/Z
 *   - characters face +Z (Blender −Y "front", after the glTF export axis swap)
 *   - scale and rotation applied in Blender (§9.10 steps 2–3); the loader
 *     never rescales, it only warns in dev when the height looks wrong
 *   - required node names (`nodes` below) present, so stages can find parts
 *
 * Meshopt geometry and KTX2 textures are supported (§1, §9.7 step 5). The
 * decoders are a lazy chunk, fetched only when a real GLB is parsed; stand-ins
 * never pay for them.
 */
import type { AnimationClip, Object3D, WebGLRenderer } from 'three';
import { Box3, Group, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MONSTER_HEIGHT, ROOSTER_HEIGHT } from '../world/layout';
import type { TierName } from './tier';
import * as standIns from '../world/standIns';

/** Load priority: hero set gates first paint, the rest streams in behind (§7.4). */
export type LoadGroup = 'hero' | 'story' | 'kitchen';

interface AssetEntry {
  /** Path under public/. */
  file: string;
  group: LoadGroup;
  standIn: () => Object3D;
  /** Expected bounding-box height in metres. Warning if off by > 35%. */
  expectHeight?: number;
  /** Expected longest bounding-box side in metres (food, §9.10 step 6). Warning if off by > 35%. */
  expectLength?: number;
  /** Node names stages look up with getObjectByName. Dev warning if missing. */
  nodes?: readonly string[];
  /** Has -medium / -low variants for the quality tiers (§7.3); falls back to the base file. */
  tiered?: boolean;
}

export const ASSETS = {
  rooster: {
    file: 'models/rooster.glb',
    group: 'hero',
    standIn: standIns.rooster,
    expectHeight: ROOSTER_HEIGHT,
    tiered: true,
  },
  reban: {
    file: 'models/reban.glb',
    group: 'hero',
    standIn: standIns.reban,
    nodes: ['planks', 'chili'],
  },
  kampung: {
    file: 'models/kampung.glb',
    group: 'hero',
    standIn: standIns.kampung,
  },
  monster: {
    file: 'models/monster.glb',
    group: 'story',
    standIn: standIns.monster,
    expectHeight: MONSTER_HEIGHT,
    nodes: ['DEF-hand_R_prop'],
    tiered: true,
  },
  dapur: {
    file: 'models/dapur.glb',
    group: 'story',
    standIn: standIns.dapur,
    nodes: ['slot_protein', 'slot_addon', 'fire', 'kuali', 'lesung', 'antan', 'plate'],
  },
  ayam: { file: 'models/ayam.glb', group: 'kitchen', standIn: standIns.ayam, expectLength: 0.12 },
  talapia: { file: 'models/talapia.glb', group: 'kitchen', standIn: standIns.talapia, expectLength: 0.25 },
  keli: { file: 'models/keli.glb', group: 'kitchen', standIn: standIns.keli, expectLength: 0.3 },
  /**
   * Story clips for both rigs (§7.4). In the hero set so the rooster never shows its
   * bind pose: hero set = reban + kampung + rooster + clips ≈ 1.0 MB (budget 1.5 MB).
   */
  storyAnims: { file: 'anims/story.glb', group: 'hero', standIn: () => new Group() },
  /** Kitchen clips (§7.4: loaded during the Kampung scene). */
  kitchenAnims: { file: 'anims/kitchen.glb', group: 'kitchen', standIn: () => new Group() },
} as const satisfies Record<string, AssetEntry>;

export type AssetKey = keyof typeof ASSETS;

export interface LoadedAsset {
  key: AssetKey;
  scene: Object3D;
  animations: AnimationClip[];
  source: 'glb' | 'stand-in';
  /** Why a stand-in was used, or a contract warning for a real GLB. */
  note?: string;
}

const GLB_MAGIC = 0x46546c67; // "glTF"
const FBX_MAGIC = 0x6479614b; // "Kayd" — "Kaydara FBX Binary"

export class AssetLoader {
  private readonly gltf = new GLTFLoader();
  private readonly cache = new Map<AssetKey, Promise<LoadedAsset>>();
  private readonly base: string;
  private readonly renderer: WebGLRenderer;
  private decoders: Promise<void> | null = null;

  constructor(
    renderer: WebGLRenderer,
    private readonly tier: TierName = 'high',
    base = import.meta.env.BASE_URL,
  ) {
    this.renderer = renderer;
    this.base = base;
  }

  /** Meshopt + KTX2 decoders, loaded once on the first real GLB. */
  private ensureDecoders(): Promise<void> {
    this.decoders ??= Promise.all([
      import('three/examples/jsm/libs/meshopt_decoder.module.js'),
      import('three/examples/jsm/loaders/KTX2Loader.js'),
    ]).then(([{ MeshoptDecoder }, { KTX2Loader }]) => {
      this.gltf.setMeshoptDecoder(MeshoptDecoder);
      // Transcoder files are resolved and bundled by three via import.meta.url.
      this.gltf.setKTX2Loader(new KTX2Loader().detectSupport(this.renderer));
    });
    return this.decoders;
  }

  load(key: AssetKey): Promise<LoadedAsset> {
    let p = this.cache.get(key);
    if (!p) {
      p = this.fetchAsset(key);
      this.cache.set(key, p);
    }
    return p;
  }

  /** Load every asset in a group; `onProgress` gets 0–1 as each one settles. */
  async loadGroup(group: LoadGroup, onProgress?: (f: number) => void): Promise<LoadedAsset[]> {
    const keys = (Object.keys(ASSETS) as AssetKey[]).filter((k) => ASSETS[k].group === group);
    let done = 0;
    onProgress?.(0);
    return Promise.all(
      keys.map((k) =>
        this.load(k).then((a) => {
          onProgress?.(++done / keys.length);
          return a;
        }),
      ),
    );
  }

  private async fetchAsset(key: AssetKey): Promise<LoadedAsset> {
    const entry: AssetEntry = ASSETS[key];
    let url = `${this.base}${entry.file}`;
    const fallback = (note: string): LoadedAsset => ({
      key,
      scene: entry.standIn(),
      animations: [],
      source: 'stand-in',
      note,
    });

    const get = async (u: string): Promise<ArrayBuffer | string> => {
      try {
        const res = await fetch(u, { headers: { Accept: 'model/gltf-binary' } });
        return res.ok ? await res.arrayBuffer() : `${u}: HTTP ${res.status}`;
      } catch (err) {
        return `${u}: ${String(err)}`;
      }
    };
    // Static hosts and the Vite dev server answer unknown paths with index.html,
    // so check the bytes rather than trusting a 200.
    const magicOf = (b: ArrayBuffer) => (b.byteLength >= 4 ? new DataView(b).getUint32(0, true) : 0);

    let got: ArrayBuffer | string = '';
    if (entry.tiered && this.tier !== 'high') {
      const tierUrl = url.replace(/\.glb$/, `-${this.tier}.glb`);
      got = await get(tierUrl);
      if (typeof got !== 'string' && magicOf(got) === GLB_MAGIC) url = tierUrl;
      else got = '';
    }
    if (got === '') got = await get(url);
    if (typeof got === 'string') return fallback(got);
    const buf = got;
    const magic = magicOf(buf);
    if (magic === FBX_MAGIC) {
      return fallback(`${url} is an FBX file with a .glb name (§9.10 step 1): export a real GLB from Blender`);
    }
    if (magic !== GLB_MAGIC) return fallback(`${url}: not found (no glTF binary)`);

    try {
      await this.ensureDecoders();
      const resourcePath = url.slice(0, url.lastIndexOf('/') + 1);
      const gltf = await this.gltf.parseAsync(buf, resourcePath);
      const scene = gltf.scene;
      scene.name = key;
      const asset: LoadedAsset = { key, scene, animations: gltf.animations, source: 'glb' };
      const warnings = checkContract(entry, scene);
      if (warnings.length) asset.note = warnings.join('; ');
      return asset;
    } catch (err) {
      return fallback(`${url}: parse failed: ${String(err)}`);
    }
  }
}

function checkContract(entry: AssetEntry, scene: Object3D): string[] {
  const out: string[] = [];
  const size = new Box3().setFromObject(scene).getSize(new Vector3());
  const check = (label: string, actual: number, expected: number | undefined) => {
    if (!expected) return;
    const ratio = actual / expected;
    if (ratio < 0.65 || ratio > 1.35) {
      out.push(`${label} ${actual.toFixed(2)} m, expected ~${expected} m (apply scale in Blender, §9.10)`);
    }
  };
  check('height', size.y, entry.expectHeight);
  check('length', Math.max(size.x, size.y, size.z), entry.expectLength);
  for (const n of entry.nodes ?? []) {
    if (!scene.getObjectByName(n)) out.push(`missing node "${n}"`);
  }
  return out;
}

/**
 * A placeholder group a stage can add to its scene graph immediately. The
 * asset (real or stand-in) is attached when it resolves; stages read
 * `slot.asset` (null until then) and must cope with it being absent.
 */
export class AssetSlot extends Group {
  asset: LoadedAsset | null = null;
  private readonly listeners: Array<(a: LoadedAsset) => void> = [];

  constructor(loader: AssetLoader, key: AssetKey) {
    super();
    this.name = `slot:${key}`;
    loader.load(key).then((a) => {
      this.asset = a;
      this.add(a.scene);
      for (const fn of this.listeners) fn(a);
      this.listeners.length = 0;
    });
  }

  /** Run once the asset is attached (immediately if it already is). */
  onReady(fn: (a: LoadedAsset) => void): void {
    if (this.asset) fn(this.asset);
    else this.listeners.push(fn);
  }
}
