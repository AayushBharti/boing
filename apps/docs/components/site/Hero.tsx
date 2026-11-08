import Link from 'next/link';
import { Fragment } from 'react';
import { Arrow } from '@/components/site/icons';
import { cn } from '@/lib/cn';

// Server-renderable hero primitives. The client pieces live in their own modules: HeroSky (scroll-linked sky) and
// InstallButton (copy to clipboard).

interface RiseWordsProps {
  text: string;
  className?: string;
}

/**
 * Heading whose words rise one at a time out of a line mask (hero-word, .13s + i × .042s; runs on load).
 *
 * Markup: `<div><span aria-hidden>…animated words…</span><h1>{text}</h1></div>`. The aria-hidden copy is in flow and is
 * what you see; it sets the block's size and wrapping. The real heading is laid exactly over it (absolute, same font,
 * transparent fill), so there is one heading, read once by screen readers, its text stays selectable, and the HTML
 * keeps `>text</h1>` literal for SEO and the build test. Masks use clip-path rather than overflow:hidden so the
 * inline-block baselines match plain text. DESIGN.md's extra .05s per line break is omitted: breaks depend on viewport
 * width and are unknown on the server. Put type styles (size, weight, tracking, colour, text-wrap) in `className`;
 * they apply to the wrapper and both copies inherit them. Returns the wrapper div.
 */
export function RiseWords({ text, className = '' }: RiseWordsProps) {
  const words = text.split(' ');
  return (
    <div className={cn('relative', className)}>
      <span aria-hidden className="block select-none">
        {words.map((word, i) => (
          <Fragment key={`${i}-${word}`}>
            {i > 0 && ' '}
            <span className="inline-block [clip-path:inset(-0.4em_-0.3em_-0.14em_-0.3em)]">
              <span className="hero-word inline-block" style={{ animationDelay: `${(0.13 + i * 0.042).toFixed(3)}s` }}>
                {word}
              </span>
            </span>
          </Fragment>
        ))}
      </span>
      <h1 className="absolute inset-0 m-0 [font:inherit] [letter-spacing:inherit] [-webkit-text-fill-color:transparent]">{text}</h1>
    </div>
  );
}

interface PillLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

/** Small glass chip link with an arrow, for the line above a hero heading (use on the dark sky). Returns a Link. */
export function PillLink({ href, children, className = '' }: PillLinkProps) {
  return (
    <Link
      href={href}
      className={cn('group btn-press inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/[0.08] py-1 pr-3 pl-3.5 text-[13px] leading-tight font-medium text-white/90 no-underline ring-1 ring-white/15 ring-inset hover:bg-white/[0.14] hover:text-white', className)}
    >
      {children}
      <Arrow className="size-3" />
    </Link>
  );
}

interface ButtonLinkProps {
  href: string;
  children: React.ReactNode;
  /** 'light' = white button (on the sky or paper), 'dark' = ink button (on paper). */
  variant?: 'light' | 'dark';
  className?: string;
}

/** Absolute http(s) URLs leave the site, so they render as a plain new-tab anchor instead of a Next Link. */
const EXTERNAL = /^https?:\/\//;

/**
 * 48px call-to-action link with a nudging arrow, e.g. "Read the docs". Absolute URLs open in a new tab
 * (`rel="noreferrer"`). Returns a Link, or an anchor for external hrefs.
 */
export function ButtonLink({ href, children, variant = 'light', className = '' }: ButtonLinkProps) {
  const tone = variant === 'light' ? 'bg-white text-ink shadow-lift hover:bg-paper-hover' : 'bg-ink text-white hover:bg-ink-hover';
  const classes = `group btn-press inline-flex h-12 items-center gap-2 rounded-btn pr-[18px] pl-5 text-[15px] font-medium no-underline ${tone} ${className}`;
  if (EXTERNAL.test(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {children}
        <Arrow />
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
      <Arrow />
    </Link>
  );
}
