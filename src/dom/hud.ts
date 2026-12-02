/**
 * HUD (SPEC §3.2, §8.4):
 *   - chapter rail (desktop), 2px progress bar (mobile), ticks jump (§4.4)
 *   - Meter Pedas: five chillies, a pure function of p, aria-hidden
 *   - chapter live region, nav frosted from 120vh
 *   - toast (polite live region) and onomatopoeia pops (aria-hidden)
 * Writes the DOM only when a value changes (no per-frame layout churn).
 */
import gsap from 'gsap';
import { copy } from '../copy';
import { ramp, toVh } from '../core/story';
import { h } from './menuPanel';

/** Where each chapter tick lands: story vh, or a section id. */
const CHAPTERS: ReadonlyArray<{ vh?: number; id?: string; at: number }> = [
  { vh: 180, at: 120 },
  { vh: 345, at: 330 },
  { vh: 440, at: 420 },
  { vh: 740, at: 700 },
  { id: 'menu', at: 860 },
  { id: 'order', at: Infinity },
];

const CHILI_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3c1 0 2 1 2 2-1 0-2 1-2 2 3 1 5 4 4 8-1 5-7 7-12 6-2 0-3-2-1-2 5-1 8-4 8-9 0-2-1-3-1-4 0-2 1-3 2-3z"/></svg>';

export interface Hud {
  update(p: number, pageProgress: number, orderInView: boolean, menuOpen: boolean): void;
  toast(msg: string): void;
  pop(word: string): void;
}

export function mountHud(jump: (target: { vh?: number; id?: string }, distance: number) => void): Hud {
  // Chapter rail
  const ticks = copy.chapters.map((label, i) => {
    const b = h('button', { type: 'button', className: 'rail-tick' }, h('span', { className: 'rail-label' }, label));
    b.addEventListener('click', () => jump(CHAPTERS[i]!, Math.abs(i - current)));
    return b;
  });
  const fill = h('span', { className: 'rail-fill' });
  const rail = h('nav', { className: 'rail', 'aria-label': copy.hud.railLabel }, h('span', { className: 'rail-track' }, fill), ...ticks);
  const bar = h('div', { className: 'progress-bar', 'aria-hidden': 'true' }, h('span', {}));

  // Meter Pedas
  const chilis = Array.from({ length: 5 }, () => {
    const s = h('span', { className: 'chili' });
    s.innerHTML = CHILI_SVG;
    return s;
  });
  const meterLabel = h('span', { className: 'meter-label' }, copy.transformation.meterLabel);
  const meter = h('div', { className: 'meter', 'aria-hidden': 'true' }, h('div', { className: 'meter-chilis' }, ...chilis), meterLabel);

  const live = h('div', { className: 'visually-hidden', 'aria-live': 'polite' });
  const toastEl = h('div', { className: 'toast', role: 'status', 'aria-live': 'polite' });
  const pops = h('div', { className: 'pops', 'aria-hidden': 'true' });
  document.body.append(rail, bar, meter, live, toastEl, pops);
  const nav = document.querySelector<HTMLElement>('.nav')!;

  let current = -1;
  let lastFill = -1;
  let lastChilis = -1;
  let meterOn: boolean | null = null;
  let berapi: boolean | null = null;
  let frosted: boolean | null = null;
  let railHidden: boolean | null = null;

  return {
    update(p, pageProgress, orderInView, menuOpen) {
      const vh = toVh(p);
      // Chapter
      let ch = -1;
      for (let i = 0; i < CHAPTERS.length; i++) if (vh >= CHAPTERS[i]!.at && (p < 1 || i >= 4)) ch = i;
      if (p >= 1) ch = orderInView ? 5 : 4;
      if (ch !== current) {
        ticks.forEach((t, i) => t.toggleAttribute('aria-current', i === ch));
        if (ch >= 0) live.textContent = copy.hud.chapterAnnounce(copy.chapters[ch]!);
        current = ch;
      }
      const f = Math.round(pageProgress * 1000) / 1000;
      if (f !== lastFill) {
        fill.style.transform = `scaleY(${f})`;
        (bar.firstChild as HTMLElement).style.transform = `scaleX(${f})`;
        lastFill = f;
      }
      const hideRail = menuOpen;
      if (hideRail !== railHidden) {
        rail.classList.toggle('is-hidden', hideRail);
        railHidden = hideRail;
      }
      // Meter Pedas: visible 260–420vh, fills 1→5 over 260–330vh, BERAPI! at 330vh.
      const on = vh >= 260 && vh < 420;
      if (on !== meterOn) {
        meter.classList.toggle('is-on', on);
        meterOn = on;
      }
      const n = vh < 260 ? 0 : 1 + Math.floor(ramp(vh, 260, 330) * 4);
      if (n !== lastChilis) {
        chilis.forEach((c, i) => c.classList.toggle('is-lit', i < n));
        lastChilis = n;
      }
      const hot = vh >= 330;
      if (hot !== berapi) {
        meter.classList.toggle('is-berapi', hot);
        meterLabel.textContent = hot ? copy.transformation.meterEnd : copy.transformation.meterLabel;
        berapi = hot;
      }
      const fr = vh >= 120;
      if (fr !== frosted) {
        nav.classList.toggle('is-frosted', fr);
        frosted = fr;
      }
    },
    toast(msg) {
      toastEl.textContent = msg;
      gsap.killTweensOf(toastEl);
      gsap.fromTo(toastEl, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power3.out' });
      gsap.to(toastEl, { autoAlpha: 0, duration: 0.3, delay: 2.4 });
    },
    pop(word) {
      // Bangers, yellow fill, red stroke, 120 ms overshoot, then fade (§10).
      const el = h('span', { className: 'pop' }, word);
      el.style.left = `${20 + Math.random() * 25}%`;
      el.style.top = `${30 + Math.random() * 20}%`;
      pops.append(el);
      gsap
        .timeline({ onComplete: () => el.remove() })
        .fromTo(el, { scale: 0.4, rotate: -8, autoAlpha: 0 }, { scale: 1, rotate: -4, autoAlpha: 1, duration: 0.12, ease: 'back.out(2)' })
        .to(el, { autoAlpha: 0, y: -24, duration: 0.4, delay: 0.35 });
    },
  };
}
