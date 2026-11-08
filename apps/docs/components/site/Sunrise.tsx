'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/cn';

const WORD = 'boing';
/** Wordmark size: the word spans the 1080px column (it is 2.71em wide at weight 610). */
const WORD_SIZE = 'text-[min(399px,calc((100vw-48px)/2.71))] max-[399px]:text-[calc((100vw-32px)/2.71)]';

/**
 * Giant "boing" sunrise at the foot of the page: a blue glow with the word rising out of the footer's bottom edge.
 * Each time 30% of it comes on screen the letters rise (stagger .045s) and the glow swells; until JS arms it (and
 * always under reduced motion) it shows its final state. Returns the sunrise block.
 */
export function Sunrise() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      return;
    }
    el.dataset.state = 'armed';
    const observer = new IntersectionObserver(
      (entries) => {
        // Replays on every visit: rise when it comes into view, drop back below the edge once it has left.
        const ratio = entries[entries.length - 1]?.intersectionRatio ?? 0;
        if (ratio >= 0.3) {
          el.dataset.state = 'awake';
        } else if (ratio === 0) {
          el.dataset.state = 'armed';
        }
      },
      { threshold: [0, 0.3] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className={cn('group/sun relative row-start-6 mx-auto h-[0.76em] w-full max-w-[1080px] leading-none', WORD_SIZE)}>
      {/* group-data-[state=armed] = before the entrance: glow small and low, letters below the footer edge. */}
      <div
        aria-hidden
        className={cn('pointer-events-none absolute -inset-x-[2.04em] -top-[0.42em] -bottom-[0.83em] bg-[radial-gradient(closest-side,rgb(110_160_255)_0%,rgb(61_123_255)_14%,rgb(31_91_255)_36%,rgb(20_64_200)_52%,rgb(11_47_134/0.72)_69%,rgb(10_23_51/0.36)_86%,rgb(5_10_23/0)_100%)] transition-[translate,scale,opacity] duration-[1.4s] ease-out-expo group-data-[state=armed]/sun:translate-y-[14%] group-data-[state=armed]/sun:scale-x-[0.72] group-data-[state=armed]/sun:scale-y-[0.42] group-data-[state=armed]/sun:opacity-55')}
      />
      <Link href="/#top" aria-label="Boing, back to top" className="relative -mt-[0.213em] flex justify-center font-[610] tracking-[-0.008em] no-underline">
        {Array.from(WORD).map((letter, i) => (
          <span
            key={`${i}-${letter}`}
            aria-hidden
            style={{ transitionDelay: `${(i * 0.045).toFixed(3)}s` }}
            className={cn('block bg-[linear-gradient(var(--color-on-dark)_34%,rgb(190_210_255)_100%)] bg-clip-text text-transparent transition-[translate] duration-[0.9s] ease-out-expo group-data-[state=armed]/sun:translate-y-[104%]')}
          >
            {letter}
          </span>
        ))}
      </Link>
    </div>
  );
}
