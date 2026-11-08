'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion, subscribeScroll } from '@/lib/motion';
import { cn } from '@/lib/cn';

/** Scroll distance (px) over which the frame flattens. */
const TILT_MAX = 600;

interface ShowcaseProps {
  /** Rendered inside the dark stage (radius 20, aspect 1200/694). The stage is `position: relative`. */
  children: React.ReactNode;
  /**
   * true (default): the frame starts tilted back and flattens over the first 600px of scroll, and the block arrives with
   * the hero load animation. false: a flat frame with no entrance (playground). Always flat under reduced motion.
   */
  tilt?: boolean;
  /** id for the stage element, e.g. to point a tab's aria-controls at it. */
  stageId?: string;
  /** Extra classes for the stage, e.g. a different aspect ratio on phones. */
  stageClassName?: string;
}

/** Frame transform for tilt progress `p` (0 = tilted back, 1 = flat). Returns a CSS transform string. */
function tiltTransform(p: number): string {
  return `scale(${(0.84 + 0.16 * p).toFixed(4)}) rotateX(${(26 * (1 - p)).toFixed(3)}deg) translateY(${(40 * (1 - p)).toFixed(2)}px)`;
}

/**
 * Showcase: a glass frame holding the dark stage. Tilt is `scale(.84 + .16p) rotateX(26° × (1−p))
 * translateY(40px × (1−p))` with p = clamp(scrollY / 600). The server-rendered class holds the p = 0 pose (motion-safe
 * only); after mount the frame's inline transform is written directly, and only when p changes, so no inherited
 * custom property restyles the stage subtree each frame. Returns the scene element.
 */
export function Showcase({ children, tilt = true, stageId, stageClassName = '' }: ShowcaseProps) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current;
    if (!tilt || !el || prefersReducedMotion()) {
      return;
    }
    let last = -1;
    return subscribeScroll((y) => {
      const p = Math.min(Math.max(y / TILT_MAX, 0), 1);
      if (p !== last) {
        last = p;
        el.style.transform = tiltTransform(p);
      }
    });
  }, [tilt]);

  return (
    <div className={cn('relative mx-auto w-full max-w-[1120px]', tilt && 'hero-work')}>
      <div className="perspective-[1250px] perspective-origin-top">
        <div
          ref={frame}
          className={cn('origin-top rounded-frame bg-white/68 p-1.5 shadow-frame ring-1 ring-white/40 ring-inset', tilt && 'motion-safe:[transform:scale(0.84)_rotateX(26deg)_translateY(40px)]')}
        >
          <div id={stageId} data-dark-surface className={cn('relative aspect-[1200/694] overflow-hidden rounded-art bg-ink-deep text-white', stageClassName)}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
