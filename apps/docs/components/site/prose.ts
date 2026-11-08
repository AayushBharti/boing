import { cn } from '@/lib/cn';

/*
 * Shared class strings for page layout and running text (DESIGN.md §1 and §4 inner pages). Docs style its elements one
 * by one (H2, H3, BULLETS…); guides keep the markup their page files wrote, so GUIDE_PROSE styles the same elements
 * through descendant selectors. Tailwind only generates classes it finds written out in source, so the descendant
 * versions cannot be built from the per-element strings at runtime: they repeat the same values literally, and the two
 * must be changed together.
 */

/** Page gutter: 24px, 16px under 400px. */
export const GUTTER = 'px-6 max-[399px]:px-4';

/** Centred 1120px content container with the page gutter. */
export const CONTAINER = cn('mx-auto w-full max-w-[1120px]', GUTTER);

/**
 * Docs content column: 16.5px/1.62 ink paragraphs capped at 600px (about 75 characters), semibold strong text, inline
 * code 15.5px Google Sans Code on --color-code-bg. Code inside pre blocks keeps the code block's own look.
 */
export const PROSE =
  'text-[16.5px] leading-[1.62] text-ink ' +
  '[&_p]:m-0 [&_:is(p,li)]:max-w-[600px] [&_p]:text-pretty [&_:is(b,strong)]:font-semibold ' +
  '[&_:is(p,dd,li,td)_code]:rounded-md [&_:is(p,dd,li,td)_code]:bg-code-bg [&_:is(p,dd,li,td)_code]:px-[5px] [&_:is(p,dd,li,td)_code]:py-px [&_:is(p,dd,li,td)_code]:wrap-anywhere ' +
  '[&_:is(p,dd,li,td,dt)_code]:font-mono [&_:is(p,dd,li,td,dt)_code]:text-[15.5px] [&_:is(td,dt,dd)_code]:text-[14px]';

/** Link inside running text: blue with a light blue underline that darkens on hover (same as GUIDE_PROSE links). */
export const PROSE_LINK =
  'text-blue underline decoration-blue/35 underline-offset-[0.2em] transition-[text-decoration-color] duration-(--t-out) ease-hover hover:decoration-blue';

/** Section heading: 32px/600, -0.032em. */
export const H2 = 'm-0 text-[32px] leading-[1.15] font-semibold tracking-[-0.032em] text-ink text-balance';

/** Sub-heading inside a section: 17px/600, -0.02em, extra space above. */
export const H3 = 'm-0 mt-5 text-[17px] leading-[1.4] font-semibold tracking-[-0.02em] text-ink';

/** White card for grouped content: radius 24, --shadow-card. */
export const CARD = 'rounded-card bg-white shadow-card';

/** Two-column option list inside a card: names left, explanations right, hairlines between rows. */
export const OPTS =
  'm-0 grid grid-cols-[max-content_minmax(0,1fr)] px-6 py-2 text-[15px] leading-[1.55] *:border-b *:border-line *:py-3.5 [&>:nth-last-child(-n+2)]:border-b-0 [&>dd]:m-0 [&>dd]:ps-6 [&>dd]:text-text-2 max-[479px]:px-4 max-[479px]:[&>dd]:ps-4';

/** Bullet list with 6px blue dot markers and a 22px left pad. */
export const BULLETS =
  'm-0 grid list-none gap-2.5 p-0 [&>li]:relative [&>li]:ps-[22px] [&>li]:before:absolute [&>li]:before:start-1 [&>li]:before:top-[0.66em] [&>li]:before:size-1.5 [&>li]:before:rounded-full [&>li]:before:bg-blue';

/** Keyboard key. */
export const KBD = 'rounded-md bg-white px-1.5 py-px font-mono text-[14px] text-ink shadow-[0_0_0_1px_rgb(5_10_23/0.1),0_1px_0_rgb(5_10_23/0.1)]';

/** Table header and body cell. */
export const CELL = 'border-b border-line px-5 py-3 text-start align-top text-[15px] leading-[1.5]';

/** Guide article body: the rules above as descendant selectors, scoped to the body so nav, footer and cards are untouched. */
export const GUIDE_PROSE = [
  'text-[16.5px]/[1.62] text-ink',
  '[&_h2]:mt-[72px] [&_h2]:mb-4 [&_h2]:text-[32px]/[1.15] [&_h2]:font-semibold [&_h2]:tracking-[-0.032em] [&_h2]:text-balance',
  '[&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:text-[17px]/[1.4] [&_h3]:font-semibold [&_h3]:tracking-[-0.02em] [&_h3]:text-balance',
  '[&_p]:my-4 [&_:is(p,li)]:text-pretty [&_:is(p,ul,ol,h3)]:max-w-[600px]',
  '[&_ul]:my-5 [&_ul]:list-none [&_ul]:ps-[22px] [&_li]:relative [&_li]:my-2',
  "[&_ul>li]:before:absolute [&_ul>li]:before:top-[0.66em] [&_ul>li]:before:-left-4 [&_ul>li]:before:size-1.5 [&_ul>li]:before:rounded-full [&_ul>li]:before:bg-blue [&_ul>li]:before:content-['']",
  '[&_a:not([data-logo])]:text-blue [&_a:not([data-logo])]:underline [&_a:not([data-logo])]:decoration-blue/35 [&_a:not([data-logo])]:underline-offset-[0.2em] [&_a:not([data-logo]):hover]:decoration-blue',
  '[&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:bg-code-bg [&_:not(pre)>code]:px-[5px] [&_:not(pre)>code]:py-px [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[15.5px] [&_:not(pre)>code]:tracking-normal',
  '[&_kbd]:inline-block [&_kbd]:min-w-6 [&_kbd]:rounded-md [&_kbd]:bg-white [&_kbd]:px-1.5 [&_kbd]:text-center [&_kbd]:font-mono [&_kbd]:text-[14px]/[1.6] [&_kbd]:shadow-[0_0_0_1px_rgb(5_10_23/0.1),0_1px_0_rgb(5_10_23/0.1)]',
  '[&_table]:w-full [&_table]:border-collapse [&_table]:text-[15px]/[1.5]',
  '[&_:is(th,td)]:border-b [&_:is(th,td)]:border-line [&_:is(th,td)]:py-3 [&_:is(th,td)]:pr-4 [&_:is(th,td)]:text-start [&_:is(th,td)]:align-top [&_tr:last-child>td]:border-b-0',
  '[&_th]:text-[14px] [&_th]:font-medium [&_th]:text-text-2',
].join(' ');
