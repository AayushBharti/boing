'use client';

import { useEffect, useRef } from 'react';
import { GUTTER } from '@/components/site/prose';
import { prefersReducedMotion, subscribeScroll } from '@/lib/motion';
import { cn } from '@/lib/cn';

/** Scroll distance (px) over which the hero glow reaches its final scale and offset. */
const SCROLL_MAX = 600;

const SKY_FULL =
  'bg-[linear-gradient(180deg,var(--color-ink-deep)_0%,var(--color-ink-2)_20%,var(--color-navy)_50%,var(--color-blue)_70%,var(--color-blue-hot)_78%,var(--color-sky)_90%,var(--color-paper)_100%)]';

/** Hero box: the sky runs night-to-paper over the whole box, so content overlapping its bottom (the showcase) sits on the light horizon. */
const HERO_BOX = cn('overflow-hidden', GUTTER, 'pt-[clamp(140px,22vh,208px)] pb-[300px]');
/** Wide elliptical sun: closest-side on the wide box makes the ellipse; the ::after is the brighter inner highlight. */
const SUN_CORE =
  'hero-sun-core absolute inset-0 bg-[radial-gradient(closest-side,rgb(110_160_255/0.62)_0%,rgb(61_123_255/0.46)_26%,rgb(61_123_255/0.16)_52%,rgb(61_123_255/0)_74%)] after:absolute after:top-[18%] after:left-[30%] after:h-[52%] after:w-[40%] after:bg-[radial-gradient(closest-side,rgb(170_200_255/0.4),rgb(120_165_255/0.12)_55%,transparent)] after:content-[""]';
/** Load veil: darkens the middle of the sky, then fades out (hero-fade-out). */
const VEIL = 'hero-veil absolute inset-0 bg-[linear-gradient(rgb(5_10_23/0)_18%,rgb(5_10_23/0.78)_46%,rgb(10_20_40/0.7)_72%,rgb(10_20_40/0)_94%)]';

/**
 * Night-to-day sky behind the home hero: gradient, film grain, a rising sun, load veil and scroll-linked glow.
 * Any descendant with `data-parallax="0.24"` drifts up by scrollY × that factor while the hero is visible (skipped
 * under reduced motion). The glow and parallax nodes get inline transforms only when the clamped scroll value changes,
 * so frames past the hero cost nothing; the hero's height is cached by a ResizeObserver. While the hero is off-screen
 * it carries `data-offscreen` (pauses the sun's breathing in globals.css) and the glow drops its will-change.
 * Returns a `div[data-hero]` with `children` on top.
 */
export function HeroSky({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const glowEl = glow.current;
    if (!el || !glowEl) {
      return;
    }
    const reduced = prefersReducedMotion();
    const visibility = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1]?.isIntersecting ?? true;
      el.toggleAttribute('data-offscreen', !visible);
      glowEl.style.willChange = visible && !reduced ? 'transform' : '';
    });
    visibility.observe(el);
    if (reduced) {
      return () => visibility.disconnect();
    }

    const nodes = Array.from(el.querySelectorAll<HTMLElement>('[data-parallax]'), (node) => ({ node, factor: Number(node.dataset.parallax) || 0 }));
    let height = el.offsetHeight;
    let last = -1;
    /** Writes the glow and parallax transforms for scroll position `y`, skipping unchanged values. Returns nothing. */
    const paint = (y: number) => {
      const visibleY = Math.min(Math.max(y, 0), height);
      if (visibleY === last) {
        return;
      }
      last = visibleY;
      const p = Math.min(visibleY / SCROLL_MAX, 1);
      glowEl.style.transform = `translateY(${(37 * p).toFixed(2)}px) scale(${(1 + 0.06 * p).toFixed(4)})`;
      for (const { node, factor } of nodes) {
        node.style.transform = `translate3d(0, ${(-visibleY * factor).toFixed(1)}px, 0)`;
      }
    };
    const resize = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1]?.borderBoxSize[0];
      height = box ? box.blockSize : el.offsetHeight;
      last = -1;
      paint(window.scrollY);
    });
    resize.observe(el);
    const unsubscribe = subscribeScroll(paint);
    return () => {
      visibility.disconnect();
      resize.disconnect();
      unsubscribe();
    };
  }, []);

  return (
    <div ref={root} data-hero="full" className={cn('relative isolate text-white', HERO_BOX, SKY_FULL)}>
      <div
        ref={glow}
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 [mask-image:linear-gradient(#000_70%,transparent_88%)]"
      >
        <div className="hero-sun absolute top-[44%] -right-[10%] -bottom-[16%] -left-[10%]">
          <div className={SUN_CORE} />
        </div>
      </div>
      <div aria-hidden className={cn('pointer-events-none -z-10', VEIL)} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-(image:--grain) opacity-[0.22] mix-blend-overlay" />
      {children}
    </div>
  );
}
