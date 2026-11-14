import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface PageHeadProps {
  /** 18px kicker mark, e.g. `<BookIcon />`. */
  icon: ReactNode;
  /** Kicker label: "Docs", "Guide", "Playground". */
  kicker: string;
  /** h1 content. The h1 itself carries no attributes (the guide build test matches a bare `<h1>`). */
  title: ReactNode;
  intro: ReactNode;
  /** Button row under the intro, usually two `ButtonLink`s. */
  actions: ReactNode;
  /** Grid placement from the page, e.g. `lg:col-start-1`. */
  className?: string;
}

/** The h1 is styled from the header so it renders as a bare `<h1>`: clamp(32px,9vw,60px)/1.03, 600, -0.042em. */
const TITLE =
  '[&_h1]:m-0 [&_h1]:text-[clamp(32px,9vw,60px)] [&_h1]:leading-[1.03] [&_h1]:font-semibold [&_h1]:tracking-[-0.042em] [&_h1]:text-balance [&_h1]:text-ink';
/** Inline code inside the intro sits at the intro's size. */
const INTRO_CODE =
  '[&_code]:rounded-md [&_code]:bg-code-bg [&_code]:px-[5px] [&_code]:py-px [&_code]:font-mono [&_code]:text-[16.5px] [&_code]:tracking-normal';

/**
 * Inner-page head (DESIGN.md §4): blue kicker (icon + label), 60px h1, 18px intro and a row of actions, in a 600px column.
 * Returns a header element.
 */
export function PageHead({ icon, kicker, title, intro, actions, className = '' }: PageHeadProps) {
  return (
    <header className={cn('grid max-w-[600px] justify-items-start gap-5', TITLE, className)}>
      <p className="m-0 inline-flex items-center gap-2 text-[14px] font-medium text-blue">
        {icon}
        {kicker}
      </p>
      <h1>{title}</h1>
      <p className={cn('m-0 max-w-[576px] text-[18px] leading-[1.55] text-pretty text-text-2', INTRO_CODE)}>{intro}</p>
      <div className="mt-2 flex flex-wrap gap-3">{actions}</div>
    </header>
  );
}
