'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion, subscribeScroll } from '@/lib/motion';
import { cn } from '@/lib/cn';

/** A track is a list of `[progress, value]` stops, sorted by progress; values between stops are linear. */
type Track = readonly (readonly [number, number])[];

/**
 * Scroll timeline, sampled every 2.5% of progress. Lengths: `sunY` and
 * `night` in viewport heights, `keyY` and `leadY` in % of the line's own box.
 */
const T = {
  sunY: [[0, 0.12], [0.025, 0.082], [0.05, 0.047], [0.075, 0.015], [0.1, -0.013], [0.125, -0.038], [0.15, -0.06], [0.175, -0.078], [0.2, -0.093], [0.225, -0.105], [0.25, -0.114], [0.275, -0.118], [0.3, -0.12], [0.65, -0.12], [0.675, -0.115], [0.7, -0.107], [0.725, -0.094], [0.75, -0.076], [0.775, -0.054], [0.8, -0.028], [0.825, 0.004], [0.85, 0.039], [0.875, 0.079], [0.9, 0.124], [0.925, 0.174], [0.95, 0.228], [0.975, 0.25]],
  sunScale: [[0, 0.5], [0.025, 0.599], [0.05, 0.686], [0.075, 0.763], [0.1, 0.83], [0.125, 0.885], [0.15, 0.93], [0.175, 0.963], [0.2, 0.986], [0.225, 0.998], [0.25, 1], [0.275, 1.015], [0.3, 1.074], [0.325, 1.211], [0.35, 1.459], [0.375, 1.842], [0.4, 2.405], [0.425, 3], [0.65, 3], [0.675, 2.942], [0.7, 2.83], [0.725, 2.658], [0.75, 2.427], [0.775, 2.141], [0.8, 1.83], [0.825, 1.575], [0.85, 1.383], [0.875, 1.246], [0.9, 1.169], [0.925, 1.15]],
  sunOpacity: [[0.825, 1], [0.85, 0.98], [0.875, 0.81], [0.9, 0.5], [0.925, 0.19], [0.95, 0.02], [0.975, 0]],
  flood: [[0.3, 0], [0.425, 1]],
  nightGround: [[0.635, 0], [0.65, 0.07], [0.675, 0.21], [0.7, 0.41], [0.725, 0.63], [0.75, 0.82], [0.775, 0.95], [0.8, 1]],
  night: [[0.525, -1.775], [0.55, -1.772], [0.575, -1.744], [0.6, -1.683], [0.625, -1.589], [0.65, -1.466], [0.675, -1.308], [0.7, -1.123], [0.725, -0.959], [0.75, -0.827], [0.775, -0.729], [0.8, -0.661], [0.825, -0.626], [0.85, -0.62]],
  keyBlur4: [[0.175, 1], [0.2, 0.66], [0.225, 0]],
  keyBlur1: [[0.15, 0], [0.2, 1], [0.3, 1], [0.35, 0]],
  keySharp: [[0.25, 0], [0.3, 0.51], [0.325, 1]],
  keyScale: [[0.2, 1.05], [0.3, 1]],
  keyY: [[0.725, 0], [0.75, -0.5], [0.775, -5.6], [0.8, -15.4], [0.825, -27.5], [0.85, -38.8], [0.875, -47], [0.9, -50]],
  leadSharp: [[0.525, 1], [0.55, 0.98], [0.575, 0]],
  leadBlur2: [[0.525, 0], [0.55, 0.85], [0.575, 1], [0.6, 0.65], [0.625, 0.3], [0.65, 0]],
  leadBlur6: [[0.6, 0], [0.625, 0.99], [0.65, 0.97], [0.675, 0.83], [0.7, 0.61], [0.725, 0.32], [0.75, 0]],
  leadY: [[0.55, 0], [0.6, -3], [0.75, -19]],
} as const satisfies Record<string, Track>;

type Layer = 'sun' | 'flood' | 'nightGround' | 'night' | 'keyBlur4' | 'keyBlur1' | 'keySharp' | 'leadSharp' | 'leadBlur2' | 'leadBlur6';

/** Value of `track` at progress `p` (held flat before the first and after the last stop). Returns a number. */
function at(track: Track, p: number): number {
  let prev: readonly [number, number] | undefined;
  for (const stop of track) {
    if (p <= stop[0]) {
      return prev ? prev[1] + ((stop[1] - prev[1]) * (p - prev[0])) / (stop[0] - prev[0]) : stop[1];
    }
    prev = stop;
  }
  return prev ? prev[1] : 0;
}

/**
 * Writes every layer's transform/opacity for progress `p`. `vh` is the stage height in px. While `near` (the section is
 * close to the viewport) each moving layer that is visible gets will-change, so the compositor keeps a layer only for
 * what is actually animating; hidden blur copies and the off-screen scene get none. Returns nothing.
 */
function paint(els: Partial<Record<Layer, HTMLElement | null>>, p: number, vh: number, near: boolean): void {
  const set = (key: Layer, opacity: number, transform?: string) => {
    const el = els[key];
    if (!el) {
      return;
    }
    el.style.opacity = opacity.toFixed(3);
    if (transform !== undefined) {
      el.style.transform = transform;
      const hint = near && opacity > 0 ? 'transform, opacity' : '';
      if (el.style.willChange !== hint) {
        el.style.willChange = hint;
      }
    }
  };
  set('sun', at(T.sunOpacity, p), `translate(-50%, -50%) translate3d(0, ${(at(T.sunY, p) * vh).toFixed(1)}px, 0) scale(${at(T.sunScale, p).toFixed(4)})`);
  set('flood', at(T.flood, p));
  set('nightGround', at(T.nightGround, p));
  set('night', 1, `translate3d(0, ${(at(T.night, p) * vh).toFixed(1)}px, 0)`);
  const key = `translate3d(0, ${at(T.keyY, p).toFixed(2)}%, 0) scale(${at(T.keyScale, p).toFixed(4)})`;
  set('keyBlur4', at(T.keyBlur4, p), key);
  set('keyBlur1', at(T.keyBlur1, p), key);
  set('keySharp', at(T.keySharp, p), key);
  const lead = `translate3d(0, ${at(T.leadY, p).toFixed(2)}%, 0)`;
  set('leadSharp', at(T.leadSharp, p), lead);
  set('leadBlur2', at(T.leadBlur2, p), lead);
  set('leadBlur6', at(T.leadBlur6, p), lead);
}

const LEAD = 'Try it in your app';
const KEY = 'Make it boing.';

/** One line of the heading, centred; `lead` sits above the stage's middle, `key` starts at it. */
const LINE = 'absolute inset-x-0 block text-center leading-[1.08] font-semibold tracking-[-0.04em] whitespace-nowrap';
const LEAD_LINE = cn(LINE, 'bottom-1/2 text-[8.4vw] text-ink motion-reduce:-translate-y-1/2 motion-reduce:text-[rgb(225_234_255/0.72)]');
const KEY_LINE = cn(LINE, 'top-1/2 origin-center text-[10.8vw] text-[rgb(240_245_255)] motion-reduce:-translate-y-1/2');

/**
 * Closing scene before the footer: a blue sun rises behind "Try it in your app / Make it boing.", floods the screen,
 * then night falls from the top and the sun sets, leaving the key line on the dark. Pinned for 2.3 extra viewports
 * (2 on phones) and driven by the shared scroll listener; only transform and opacity change per frame (will-change only near the viewport), and the blurred
 * text states are static `filter` copies that cross-fade. Reduced motion: no pin, the final dusk frame. Returns a section.
 */
export function LightFlood() {
  const section = useRef<HTMLElement>(null);
  const els = useRef<Partial<Record<Layer, HTMLElement | null>>>({});
  const bind = (key: Layer) => (el: HTMLElement | null) => {
    els.current[key] = el;
  };

  useEffect(() => {
    const el = section.current;
    if (!el || prefersReducedMotion()) {
      return;
    }
    const stage = el.firstElementChild as HTMLElement | null;
    let top = 0;
    let range = 1;
    let vh = 0;
    let last = -1;
    let near = false;
    /** Caches the section's page offset and scroll range so the scroll frame never reads layout. Returns nothing. */
    const measure = () => {
      top = el.getBoundingClientRect().top + window.scrollY;
      vh = stage?.offsetHeight ?? window.innerHeight;
      range = Math.max(el.offsetHeight - vh, 1);
      last = -1;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(document.body);
    /** Paints the frame for scroll position `y` when its progress changed. Returns nothing. */
    const frame = (y: number) => {
      const p = Math.min(Math.max((y - top) / range, 0), 1);
      if (p !== last) {
        last = p;
        paint(els.current, p, vh, near);
      }
    };
    // Within one viewport of the screen counts as near: layers are promoted just before they are needed.
    const proximity = new IntersectionObserver(
      (entries) => {
        near = entries[entries.length - 1]?.isIntersecting ?? false;
        last = -1;
        frame(window.scrollY);
      },
      { rootMargin: '100% 0px' },
    );
    proximity.observe(el);
    const unsubscribe = subscribeScroll(frame);
    return () => {
      proximity.disconnect();
      observer.disconnect();
      unsubscribe();
    };
  }, []);

  return (
    <section ref={section} aria-labelledby="flood-title" className="relative h-[330vh] max-sm:h-[300vh] motion-reduce:h-svh">
      <div className="sticky top-0 isolate h-svh overflow-hidden bg-paper motion-reduce:relative">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div ref={bind('flood')} className="absolute inset-0 bg-[#1446f0] opacity-0 motion-reduce:opacity-100" />
          <div ref={bind('nightGround')} className="absolute inset-0 bg-ink-deep opacity-0 motion-reduce:opacity-100" />
          {/* Sun: a 1.5 × stage box (at least 2.4 stage heights wide, so phones get a dome, not an egg) centred on the stage's bottom edge, painted as one soft-edged flood-blue ellipse. */}
          <div
            ref={bind('sun')}
            className="absolute top-full left-1/2 h-[150%] w-[max(150%,240svh)] bg-[radial-gradient(ellipse_48%_40%_at_50%_50%,#1446f0_0%,#1446f0_58%,rgb(20_70_240/0.8)_68%,rgb(20_70_240/0.45)_80%,rgb(20_70_240/0.15)_91%,rgb(20_70_240/0)_100%)] [transform:translate(-50%,-50%)_translateY(12vh)_scale(0.5)] motion-reduce:[transform:translate(-50%,-50%)_translateY(25vh)_scale(1.15)]"
          />
          {/* Night: two stages tall and at least 1.6 stage heights wide, with a soft dome cut out of its bottom, so it falls around the sun. Starts parked above the stage. */}
          <div
            ref={bind('night')}
            className="absolute top-0 left-1/2 ml-[min(-50%,-80svh)] h-[200%] w-[max(100%,160svh)] bg-ink-deep [mask-image:radial-gradient(ellipse_71%_40%_at_50%_100%,transparent_78%,#000_100%)] [transform:translateY(-177.5vh)] motion-reduce:[transform:translateY(-90vh)]"
          />
          <div className="absolute inset-0 bg-(image:--grain) opacity-[0.22] mix-blend-overlay" />
          <span ref={bind('leadBlur6')} className={cn(LEAD_LINE, 'opacity-0 blur-[6px] motion-reduce:hidden')}>
            {LEAD}
          </span>
          <span ref={bind('leadBlur2')} className={cn(LEAD_LINE, 'opacity-0 blur-[2px] motion-reduce:hidden')}>
            {LEAD}
          </span>
          <span ref={bind('keyBlur4')} className={cn(KEY_LINE, 'blur-[4px] motion-reduce:hidden')}>
            {KEY}
          </span>
          <span ref={bind('keyBlur1')} className={cn(KEY_LINE, 'opacity-0 blur-[1.5px] motion-reduce:hidden')}>
            {KEY}
          </span>
        </div>
        <h2 id="flood-title" className="absolute inset-0 m-0">
          <span ref={bind('leadSharp')} className={LEAD_LINE}>
            {LEAD}
          </span>{' '}
          <span ref={bind('keySharp')} className={cn(KEY_LINE, 'opacity-0 motion-reduce:opacity-100')}>
            {KEY}
          </span>
        </h2>
      </div>
    </section>
  );
}
