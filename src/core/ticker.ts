/**
 * The single loop (SPEC §1 "Glue setup"): Lenis is driven from gsap.ticker,
 * Lenis' scroll event updates ScrollTrigger (which scrubs the master
 * timeline synchronously), then the frame callback updates stages and
 * renders. One rAF for everything.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

export type FrameFn = (timeSec: number, deltaSec: number) => void;

export function startLoop(lenis: Lenis, frame: FrameFn): () => void {
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time: number, deltaMs: number) => {
    lenis.raf(time * 1000);
    frame(time, deltaMs / 1000);
  };
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => gsap.ticker.remove(tick);
}
