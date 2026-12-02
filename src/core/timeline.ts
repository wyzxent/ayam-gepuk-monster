/**
 * Master timeline (SPEC §2, §3, §4.2 rule 1): one paused GSAP timeline whose
 * time unit is story vh (0–860), scrubbed by one ScrollTrigger over the
 * #cerita section. Mobile scrolls 0.7× as far (CSS sets the section height);
 * the timeline numbers stay the same.
 *
 * Builders add fromTo tweens (camera rig, story text, uniforms) before
 * `bindScroll` is called. Nothing outside this timeline writes scroll-driven
 * values.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp, STORY_VH } from './story';

gsap.registerPlugin(ScrollTrigger);

export interface MasterTimeline {
  readonly tl: gsap.core.Timeline;
  readonly trigger: ScrollTrigger;
  /** Story progress 0–1 (1 for the whole kitchen/order/footer range). */
  p(): number;
  /** Document scrollY that lands on story vh. */
  scrollForVh(vh: number): number;
}

export function createTimeline(): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.set({}, {}, STORY_VH); // pin the duration to exactly 860 vh
  return tl;
}

export function bindScroll(tl: gsap.core.Timeline, storyEl: HTMLElement): MasterTimeline {
  const trigger = ScrollTrigger.create({
    trigger: storyEl,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true, // immediate: Lenis already smooths the scroll
    animation: tl,
  });
  return {
    tl,
    trigger,
    p: () => clamp(tl.time() / STORY_VH),
    scrollForVh: (vh) => trigger.start + ((trigger.end - trigger.start) * vh) / STORY_VH,
  };
}
