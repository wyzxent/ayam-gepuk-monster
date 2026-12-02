/**
 * Dev GUI (SPEC §1 dev only, §11 M1 "dev GUI showing p").
 * Loaded with a dynamic import behind import.meta.env.DEV, so lil-gui and
 * stats-gl never reach the production bundle.
 */
import GUI from 'lil-gui';
import Stats from 'stats-gl';
import type { WebGLRenderer } from 'three';
import { ASSETS, type AssetKey, type AssetLoader } from '../core/assets';
import { sceneAt, STORY_VH, toVh } from '../core/story';
import type { CameraRig } from '../core/cameraRig';
import type { StageManager } from '../stages/stage';

export interface DevContext {
  renderer: WebGLRenderer;
  stages: StageManager;
  rig: CameraRig;
  loader: AssetLoader;
  tierName: string;
  scrollToVh(vh: number): void;
}

export interface DevGui {
  update(p: number): void;
}

export function mountDevGui(ctx: DevContext): DevGui {
  const stats = new Stats({ trackGPU: true, horizontal: true });
  stats.init(ctx.renderer);
  stats.dom.style.cssText += ';position:fixed;left:0;bottom:0;top:auto;z-index:9999';
  document.body.appendChild(stats.dom);

  const gui = new GUI({ title: 'Gepuk Monster · dev' });
  gui.domElement.style.zIndex = '9999';
  const info = {
    p: '0.0000',
    vh: '0.0',
    scene: 'hero',
    stages: '',
    follow: '0.00',
    k0: '0.00',
    tier: ctx.tierName,
    jumpVh: 0,
  };
  gui.add(info, 'p').listen().disable();
  gui.add(info, 'vh').listen().disable();
  gui.add(info, 'scene').listen().disable();
  gui.add(info, 'stages').name('visible').listen().disable();
  gui.add(info, 'tier').disable();
  gui
    .add(info, 'jumpVh', 0, STORY_VH, 1)
    .name('jump to vh')
    .onFinishChange((v: number) => ctx.scrollToVh(v));

  const cam = gui.addFolder('camera rig').close();
  cam.add(info, 'follow').listen().disable();
  cam.add(info, 'k0').listen().disable();

  // Where each asset came from: real GLB or stand-in (+ why).
  const assets = gui.addFolder('assets');
  const sources: Record<string, string> = {};
  for (const key of Object.keys(ASSETS) as AssetKey[]) {
    sources[key] = '…';
    const c = assets.add(sources, key).listen().disable();
    void ctx.loader.load(key).then((a) => {
      sources[key] = a.source === 'glb' ? (a.note ? 'glb ⚠' : 'glb') : 'stand-in';
      if (a.note) {
        c.domElement.title = a.note;
        (a.source === 'glb' ? console.warn : console.info)(`[assets] ${key}: ${a.source} — ${a.note}`);
      }
    });
  }

  let frame = 0;
  return {
    update(p) {
      stats.update();
      if (frame++ % 6) return; // text only needs ~10 Hz
      const vh = toVh(p);
      info.p = p.toFixed(4);
      info.vh = vh.toFixed(1);
      info.scene = sceneAt(vh);
      info.stages = ctx.stages.visibleNames().join(', ');
      info.follow = ctx.rig.state.follow.toFixed(2);
      info.k0 = ctx.rig.state.k0.toFixed(2);
    },
  };
}
