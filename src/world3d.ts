/**
 * The 3D world: renderer, scene, stages, camera rig, kitchen. A lazy chunk,
 * so Three.js is only downloaded when WebGL2 exists (SPEC §8.3) and the menu
 * works before any of this arrives (§7.4).
 */
import { FogExp2, PerspectiveCamera, Scene, Vector3 } from 'three';
import { AssetLoader } from './core/assets';
import { CameraRig } from './core/cameraRig';
import { FrameMonitor } from './core/monitor';
import { Parallax, shakeAt } from './core/parallax';
import { createRenderer } from './core/renderer';
import { stillFor } from './core/stills';
import { STORY_VH, toVh } from './core/story';
import { isStacked, STACKED_QUERY, type Tier } from './core/tier';
import type { MasterTimeline } from './core/timeline';
import type { PlateState } from './kitchen/director';
import { Kitchen, type KitchenHooks } from './kitchen/kitchen';
import { DapurStage } from './stages/dapur';
import { KampungStage } from './stages/kampung';
import { MonsterStage } from './stages/monster';
import { NightStage } from './stages/night';
import { ParticlesStage } from './stages/particles';
import { RebanStage } from './stages/reban';
import { RoosterStage } from './stages/rooster';
import { StageManager } from './stages/stage';
import { TransformFxStage } from './stages/transformFx';

export interface WorldOptions {
  canvas: HTMLCanvasElement;
  master: MasterTimeline;
  tier: Tier;
  /** ?freeze: idle time t = 0 for deterministic frames (§4.5). */
  freeze: boolean;
  /** QA / forced 3D: skip the software-renderer check and the runtime monitor (QA runs in SwiftShader). */
  force3d: boolean;
  reducedMotion: boolean;
  initialPlate: PlateState;
  hooks: KitchenHooks;
  onProgress(fraction: number): void;
  onFallback(reason: string): void;
  scrollToVh(vh: number): void;
}

export type RenderMode = 'full' | 'half' | 'paused';

export interface World {
  frame(timeSec: number, dtSec: number): void;
  setPlate(plate: PlateState): void;
  present(): void;
  /** Kitchen runs only when the story is done and the menu is on screen (rules 8, 21). */
  setMenuInView(on: boolean): void;
  setRenderMode(mode: RenderMode): void;
  /** True once every asset group (hero, story, kitchen) has settled. */
  readonly allLoaded: boolean;
  /** Plate position in CSS px, for the plate-into-tray animation. */
  plateOnScreen(): { x: number; y: number } | null;
  kitchen: Kitchen;
}

export async function startWorld(o: WorldOptions): Promise<World> {
  const gl = createRenderer(o.canvas, o.tier);

  if (!o.force3d && isSoftwareRenderer(gl.renderer.getContext())) {
    o.onFallback('software renderer');
    throw new Error('fallback');
  }

  const scene = new Scene();
  scene.fog = new FogExp2(0x0f1a2b, 0.018);
  const camera = new PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 1000);

  const rig = new CameraRig();
  // Framing follows the CSS layout (stacked vs side panel), not the pointer type.
  rig.layout = isStacked() ? 'mobile' : 'desktop';
  matchMedia(STACKED_QUERY).addEventListener('change', (e) => (rig.layout = e.matches ? 'mobile' : 'desktop'));
  rig.addTo(o.master.tl);
  // The timeline was already scrubbed before this chunk arrived: replay it from 0 to now
  // so the rig's fromTo tweens render the state for the current scroll position.
  const now = o.master.tl.time();
  o.master.tl.time(0, true).time(now, true);

  const loader = new AssetLoader(gl.renderer, o.tier.name);
  const stages = new StageManager();
  stages.add(new NightStage());
  stages.add(new ParticlesStage(o.tier.fireflies));
  stages.add(new KampungStage(loader));
  stages.add(new RebanStage(loader));
  stages.add(new RoosterStage(loader));
  stages.add(new TransformFxStage());
  const monster = stages.add(new MonsterStage(loader));
  const dapur = stages.add(new DapurStage(loader));
  for (const s of stages.stages) scene.add(s.group);

  const kitchen = new Kitchen(loader, dapur, monster, o.tier.kitchenFx, o.initialPlate, o.hooks);
  kitchen.reducedMotion = o.reducedMotion;
  rig.kitchen = kitchen.camera;
  scene.add(kitchen.group);

  const parallax = new Parallax(matchMedia('(pointer: coarse)').matches);
  parallax.enabled = !o.reducedMotion;

  gl.resize(camera);
  addEventListener('resize', () => gl.resize(camera));

  // Unrecoverable context loss → static fallback (§8.3).
  let lostTimer = 0;
  o.canvas.addEventListener('webglcontextlost', () => {
    lostTimer = window.setTimeout(() => o.onFallback('context lost'), 3000);
  });
  o.canvas.addEventListener('webglcontextrestored', () => clearTimeout(lostTimer));

  const monitor = new FrameMonitor(
    o.tier,
    (t) => gl.setTier(t, camera),
    () => o.onFallback('too slow'),
  );

  // Hero set gates the 3D cross-fade; the rest streams in behind it (§7.4).
  await loader.loadGroup('hero', o.onProgress);
  let allLoaded = false;
  void loader
    .loadGroup('story')
    .then(() => loader.loadGroup('kitchen'))
    .then(() => (allLoaded = true));
  await gl.renderer.compileAsync(scene, camera); // shader warm-up during the hero

  const dev = import.meta.env.DEV
    ? (await import('./dev/gui')).mountDevGui({
        renderer: gl.renderer,
        stages,
        rig,
        loader,
        tierName: o.tier.name,
        scrollToVh: o.scrollToVh,
      })
    : null;

  o.canvas.classList.add('is-ready');

  let mode: RenderMode = 'full';
  let frameNo = 0;
  let storyDone = false;
  let menuInView = false;
  let stillId = '';
  const v = new Vector3();

  return {
    kitchen,
    get allLoaded() {
      return allLoaded;
    },
    frame(time, dt) {
      if (mode === 'paused') return;
      if (mode === 'half' && frameNo++ % 2) return;
      let p = o.master.p();
      let t = o.freeze ? 0 : time;
      if (o.reducedMotion) {
        // §8.2: still 3D frames that cross-fade per scene, settled effects, no camera flights.
        const s = stillFor(toVh(p));
        if (s.id !== stillId) {
          if (stillId) {
            o.canvas.classList.remove('is-dip');
            void o.canvas.offsetWidth;
            o.canvas.classList.add('is-dip');
          }
          stillId = s.id;
        }
        p = s.at / STORY_VH;
        t = 0;
      }
      const vh = toVh(p);
      const done = p >= 1;
      if (done !== storyDone) {
        storyDone = done;
        kitchen.setActive(storyDone && menuInView);
      }
      stages.update(p, t);
      kitchen.update(dt);
      shakeAt(o.reducedMotion ? 0 : vh, rig.shake);
      parallax.update(rig, vh, time, dt);
      rig.apply(camera, vh);
      if (gl.alive) gl.renderer.render(scene, camera);
      if (!o.force3d) monitor.sample(mode === 'half' ? dt * 0.5 : dt);
      dev?.update(p);
    },
    setPlate: (plate) => kitchen.setTarget(plate),
    present: () => kitchen.present(),
    setMenuInView(on) {
      menuInView = on;
      kitchen.setActive(storyDone && menuInView);
    },
    setRenderMode(m) {
      if (m === mode) return;
      if (mode === 'paused') monitor.resume();
      mode = m;
    },
    plateOnScreen() {
      kitchen.plateWorld(v).project(camera);
      if (v.z > 1) return null;
      return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
    },
  };
}

function isSoftwareRenderer(ctx: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const ext = ctx.getExtension('WEBGL_debug_renderer_info');
  const name = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}
