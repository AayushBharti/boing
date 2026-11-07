'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef } from 'react';
import { springEasing } from 'react-boing';
import { BALL, BRAND, MARK } from '@/lib/brand';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/cn';

const SQUASH_MS = 90;
const SPRING = springEasing({ stiffness: 320, damping: 11 });

/** Plays one squash-and-spring-back on the ball. Returns nothing; no-op under reduced motion or without WAAPI. */
function boing(el: SVGEllipseElement | null): void {
  if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) {
    return;
  }
  const total = SQUASH_MS + SPRING.duration;
  el.animate(
    [
      { scale: '1 1', easing: 'ease-out' },
      { scale: '1.2 0.7', offset: SQUASH_MS / total, easing: SPRING.easing },
      { scale: '1 1' },
    ],
    { duration: total },
  );
}

/**
 * Boing logo linking home: the blue mark (ball squashed on its floor) plus the "boing" wordmark in currentColor.
 * The ball springs once on mount and on hover. Returns a Next.js Link.
 */
export function Logo({ className = '' }: { className?: string }) {
  const ball = useRef<SVGEllipseElement>(null);
  const play = useCallback(() => boing(ball.current), []);
  useEffect(play, [play]);

  return (
    <Link
      href="/"
      aria-label="Boing home"
      data-logo
      className={cn('inline-flex min-h-6 items-center gap-2 text-[18px] leading-none font-semibold tracking-[-0.03em] no-underline', className)}
      onPointerEnter={play}
    >
      <svg aria-hidden viewBox={`0 0 ${MARK.size} ${MARK.size}`} className="size-[21px] shrink-0">
        <rect width={MARK.size} height={MARK.size} rx={MARK.radius} fill={BRAND.blue} />
        <ellipse ref={ball} cx={BALL.cx} cy={BALL.cy} rx={BALL.rx} ry={BALL.ry} fill={BRAND.ball} className="[transform-box:fill-box] [transform-origin:50%_100%]" />
      </svg>
      <span className="-translate-y-px">boing</span>
    </Link>
  );
}
