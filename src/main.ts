/**
 * Boot (SPEC §2): DOM + scroll first, then capability check → tier → the 3D
 * world as a lazy chunk. Menu, order, lokasi, text and jumps all work before
 * (and without) WebGL (§7.4, §8.3).
 *
 * URL flags (dev and QA):
 *   ?vh=320      start at story vh 320
 *   ?freeze      idle time t = 0 (deterministic frames, §4.5) + window.__gepuk QA hook
 *   ?tier=low    force a quality tier
 *   ?force3d     skip the software-renderer fallback check
 *   ?lite        force the static fallback ("Mode ringan")
 */
import './styles.css';
import './ui.css';
import gsap from 'gsap';
import Lenis from 'lenis';
import { copy } from './copy';
import { Audio } from './core/audio';
import { startLoop } from './core/ticker';
import { guessTier, hasWebGL2 } from './core/tier';
import { bindScroll, createTimeline } from './core/timeline';
import type { PlateState } from './kitchen/director';
import { mountHud } from './dom/hud';
import { createJumps } from './dom/jumps';
import { mountLocation } from './dom/location';
import { mountMenuPanel } from './dom/menuPanel';
import { mountMenuStop } from './dom/menuStop';
import { mountNavMenu } from './dom/navMenu';
import { renderMenuTable } from './dom/menuTable';
import { mountOrder } from './dom/order';
import { mountStills } from './dom/stills';
import { addStoryText } from './dom/storyText';
import { Cart, Selection } from './order/cart';
import type { World } from './world3d';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const store = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null): void {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* private mode: ignore (A18) */
    }
  },
};

async function boot(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = params.has('lite') || store.get('agm:lite') === '1';
  const root = document.documentElement;
  root.classList.toggle('is-reduced', reduced);

  // ── State + DOM that never needs WebGL ───────────────────────────────────
  if (!$('#menu-table').firstElementChild) renderMenuTable($('#menu-table'));
  $<HTMLDetailsElement>('.all-prices').open = false;

  const selection = new Selection();
  const cart = new Cart();
  let world: World | null = null;
  const audio = new Audio();

  const lenis = new Lenis({ autoRaf: false, smoothWheel: !reduced });
  const tl = createTimeline();
  addStoryText(tl, $('#cerita'), reduced);
  const master = bindScroll(tl, $('#cerita'));
  const scrollToVh = (vh: number) => {
    lenis.resize(); // Lenis measures lazily; an early jump would otherwise clamp to 0
    lenis.scrollTo(master.scrollForVh(vh), { immediate: true, force: true });
  };
  const jump = createJumps(lenis, master.scrollForVh, $('#fade'), reduced, () => world?.kitchen.director.snap());

  const hud = mountHud((target, distance) => jump(target, distance > 2));
  const stills = mountStills($('#stills'));
  const plateOf = (): PlateState => ({ protein: selection.protein, addon: selection.set.addon });

  const panel = mountMenuPanel($('#menu-app'), selection, cart, hud.toast, () => {
    world?.present();
    flyPlate();
  });
  selection.subscribe(() => {
    if (world) world.setPlate(plateOf());
    else panel.punch(); // fallback: CSS "GEPUK!" punch on the image (§5.5)
  });
  mountOrder($('#order-app'), cart, hud.toast);
  // "Dah tak sabar…" bubble: with an empty tray, take the set on screen along,
  // then the #order link scrolls there (dom/jumps.ts handles the anchor).
  $('.order-bubble').addEventListener('click', () => {
    if (cart.count === 0) {
      cart.add(selection.set, selection.qty);
      selection.setQty(1);
    }
  });
  mountLocation($('#lokasi-app'));

  mountNavMenu();
  mountMenuStop(lenis, $('#menu'));

  // Sound toggle (A14): muted by default.
  const soundBtn = $<HTMLButtonElement>('#sound-toggle');
  soundBtn.addEventListener('click', () => {
    const on = audio.toggle();
    soundBtn.textContent = on ? copy.nav.soundOn : copy.nav.soundOff;
    soundBtn.setAttribute('aria-pressed', String(on));
  });

  // Mode ringan (§6.10): static journey, remembered on this device.
  const liteBtn = $<HTMLButtonElement>('#lite-toggle');
  liteBtn.setAttribute('aria-pressed', String(lite));
  liteBtn.addEventListener('click', () => {
    store.set('agm:lite', lite ? null : '1');
    location.reload();
  });

  // Returning visitors get the skip chip (A18).
  if (store.get('agm:seen') === '1') $('#returning-chip').hidden = false;

  // ── Section tracking ─────────────────────────────────────────────────────
  const inView: Record<string, boolean> = {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) inView[e.target.id] = e.isIntersecting;
      if (inView.menu) store.set('agm:seen', '1');
      world?.setMenuInView(!!inView.menu);
    },
    { threshold: 0.15 },
  );
  for (const id of ['menu', 'order', 'lokasi', 'footer']) io.observe(document.getElementById(id)!);
  const cover = new IntersectionObserver((e) => (inView.covered = e[0]!.isIntersecting), { threshold: 0, rootMargin: '0px 0px -100% 0px' });
  cover.observe($('#footer'));

  // ── Loop ─────────────────────────────────────────────────────────────────
  startLoop(lenis, (time, dt) => {
    const p = master.p();
    const desktopMenu = !!inView.menu && innerWidth >= 1024;
    hud.update(p, lenis.progress || 0, !!inView.order, desktopMenu);
    if (!world) {
      stills.update(p);
      return;
    }
    // 30 fps under Order/Lokasi/footer, paused when fully covered (§3.1 row 6, §7.5).
    world.setRenderMode(inView.covered ? 'paused' : p >= 1 && !inView.menu && (inView.order || inView.lokasi || inView.footer) ? 'half' : 'full');
    world.frame(time, dt);
  });

  const startVh = Number(params.get('vh'));
  if (startVh > 0) scrollToVh(startVh);
  if (params.has('freeze')) {
    // QA hook for the reversal and kitchen scripts (§4.5, §5.6).
    Object.assign(window, {
      __gepuk: {
        scrollToVh,
        p: master.p,
        loaded: () => !!world?.allLoaded,
        selection,
        cart,
        kitchen: () =>
          world && {
            target: { ...world.kitchen.director.target },
            shown: { ...world.kitchen.director.shown },
            busy: world.kitchen.director.busy,
            active: world.kitchen.active,
          },
      },
    });
  }

  // ── 3D ───────────────────────────────────────────────────────────────────
  const fallback = (reason: string) => {
    console.info(`[fallback] ${reason}`);
    root.classList.add('is-fallback');
    world = null;
    stills.show();
    hideLoader();
  };
  if (lite || !hasWebGL2()) {
    fallback(lite ? 'Mode ringan' : 'no WebGL2');
    return;
  }

  const progress = $('#loader-progress');
  try {
    const { startWorld } = await import('./world3d');
    world = await startWorld({
      canvas: $<HTMLCanvasElement>('#gl'),
      master,
      tier: guessTier(),
      freeze: params.has('freeze'),
      force3d: params.has('force3d') || params.has('freeze'),
      reducedMotion: reduced,
      initialPlate: plateOf(),
      hooks: { pop: hud.pop, sound: (s) => audio.play(s) },
      onProgress: (f) => (progress.textContent = copy.loader.progress(Math.round(f * 100))),
      onFallback: fallback,
      scrollToVh,
    });
    world.setMenuInView(!!inView.menu);
    stills.hide();
  } catch (err) {
    if (!root.classList.contains('is-fallback')) fallback(String(err));
  }
  hideLoader();

  /** A small plate icon flies from the canvas into the order tray button (§5.1). */
  function flyPlate(): void {
    const tray = $('#tray-button');
    const from = world?.plateOnScreen() ?? { x: innerWidth / 2, y: innerHeight / 2 };
    const dot = document.createElement('span');
    dot.className = 'plate-fly';
    dot.setAttribute('aria-hidden', 'true');
    document.body.append(dot);
    requestAnimationFrame(() => {
      const r = tray.getBoundingClientRect();
      const to = r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth - 60, y: innerHeight - 40 };
      gsap.fromTo(
        dot,
        { x: from.x, y: from.y, scale: 1 },
        {
          x: to.x,
          y: to.y,
          scale: 0.5,
          duration: reduced ? 0.01 : 0.6,
          ease: 'power2.in',
          onComplete: () => {
            dot.remove();
            gsap.fromTo(tray, { scale: 1.15 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' });
          },
        },
      );
    });
  }
}

function hideLoader(): void {
  const el = $('#loader');
  el.classList.add('is-done');
  el.setAttribute('aria-hidden', 'true');
}

void boot();
