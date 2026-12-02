/**
 * Menu stop (stacked layout): a scroll that crosses the top of #menu, from
 * either direction, lands exactly on it and holds for a moment, so the
 * Monster + stall framing and the picker on the stall front arrive aligned
 * instead of being flung past. lenis.stop() also kills touch momentum
 * (it sets overflow: hidden on <html>). The next gesture carries on, since it
 * starts *at* the top and so is not a crossing. Jumps (nav links, "Order",
 * "Ulang cerita") pass straight through.
 */
import type Lenis from 'lenis';
import { isStacked } from '../core/tier';
import { isJumping } from './jumps';

const HOLD_MS = 600;

export function mountMenuStop(lenis: Lenis, menu: HTMLElement): void {
  let last = lenis.scroll;
  let holding = false;

  lenis.on('scroll', () => {
    const cur = lenis.scroll;
    const prev = last;
    last = cur;
    if (holding || isJumping() || !isStacked()) return;
    const top = Math.round(menu.getBoundingClientRect().top + window.scrollY);
    const crossed = (prev < top && cur > top) || (prev > top && cur < top);
    if (!crossed) return;

    holding = true;
    lenis.scrollTo(top, { immediate: true, force: true });
    last = top;
    lenis.stop();
    setTimeout(() => {
      lenis.start();
      holding = false;
    }, HOLD_MS);
  });
}
