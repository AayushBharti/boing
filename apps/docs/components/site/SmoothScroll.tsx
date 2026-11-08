'use client';

import Lenis from 'lenis';
import { useEffect } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * Mounts Lenis smooth scrolling for the whole page (lerp .1; anchor links land on each target's scroll-margin-top, --nav-clear in globals.css). Skipped under reduced motion and
 * on coarse (touch) pointers, where native scrolling is better. Renders nothing.
 */
export function SmoothScroll(): null {
  useEffect(() => {
    if (prefersReducedMotion() || matchMedia('(pointer: coarse)').matches) {
      return;
    }
    const lenis = new Lenis({ lerp: 0.1, autoRaf: true, anchors: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
