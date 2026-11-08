'use client';

import { useEffect, useRef } from 'react';

type ScrollListener = (scrollY: number) => void;

const listeners = new Set<ScrollListener>();
let frame = 0;
let attached = false;

/** True when the user asked the OS for reduced motion. Always false during server render. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Runs every listener with the current scrollY. Returns nothing; scheduled at most once per frame. */
function flush(): void {
  frame = 0;
  const y = window.scrollY;
  for (const listener of listeners) {
    listener(y);
  }
}

/** Passive scroll/resize handler that coalesces events into one rAF. Returns nothing. */
function schedule(): void {
  if (!frame) {
    frame = requestAnimationFrame(flush);
  }
}

/**
 * Subscribes to the page's one shared scroll listener (passive, rAF-throttled). The listener runs immediately with the
 * current scrollY, then once per frame while scrolling or resizing. Returns the unsubscribe function.
 */
export function subscribeScroll(listener: ScrollListener): () => void {
  listeners.add(listener);
  if (!attached) {
    attached = true;
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
  }
  listener(window.scrollY);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && attached) {
      attached = false;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

/** Calls `listener(scrollY)` each scroll frame without re-rendering (write styles to refs in it). Returns nothing. */
export function useScrollFrame(listener: ScrollListener): void {
  const latest = useRef(listener);
  useEffect(() => {
    latest.current = listener;
  });
  useEffect(() => subscribeScroll((y) => latest.current(y)), []);
}
