'use client';

import type { Position } from 'react-boing';
import { cn } from '@/lib/cn';
import { POSITIONS } from './controls';

/*
 * The playground's preview stage (DESIGN.md §4 Playground): a small app screen (an account settings form, the kind of
 * page that shows a "Changes saved" toast) as the backdrop, six dashed drop spots where a click moves the toaster, and
 * the element the app's real toaster renders into.
 */

export type PageTone = 'light' | 'dark';

/** Where each drop spot sits: 16px from the stage edges, matching where the toast lands. */
const SPOT: Record<Position, string> = {
  'top-left': 'top-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'top-right': 'top-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  'bottom-right': 'bottom-4 right-4',
};

const TONE: Record<PageTone, { page: string; card: string; field: string; muted: string; text: string; line: string; button: string; spot: string }> = {
  light: {
    page: 'bg-[#eef2f9]',
    card: 'bg-white shadow-[0_1px_2px_rgb(5_10_23/0.06),0_12px_32px_-18px_rgb(15_45_130/0.25)]',
    field: 'bg-[#f3f6fb]',
    muted: 'text-ink/55',
    text: 'text-ink',
    line: 'border-ink/[0.07]',
    button: 'bg-ink text-white',
    spot: 'border-ink/15 text-ink/55 hover:border-blue hover:bg-blue/[0.06] hover:text-blue',
  },
  dark: {
    page: 'bg-[#0b1222]',
    card: 'bg-[#121b30] shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_16px_40px_-20px_rgb(0_0_0/0.6)]',
    field: 'bg-white/[0.05]',
    muted: 'text-white/50',
    text: 'text-white/90',
    line: 'border-white/[0.07]',
    button: 'bg-white text-ink',
    spot: 'border-white/15 text-white/60 hover:border-blue-hot hover:bg-blue-hot/10 hover:text-white',
  },
};

/** The inert app screen behind the toasts. Returns a decorative, aria-hidden block. */
function AppScreen({ tone }: { tone: PageTone }) {
  const t = TONE[tone];
  const rows: [string, string][] = [
    ['Name', 'Sam Rivera'],
    ['Email', 'sam@rivera.studio'],
    ['Plan', 'Team, billed yearly'],
  ];
  return (
    <div aria-hidden className={cn('absolute inset-0 grid place-items-center p-6 select-none max-sm:p-3', t.page)}>
      <div className={cn('w-full max-w-[380px] rounded-[16px] p-5 max-sm:hidden', t.card)}>
        <p className={cn('m-0 text-[15px] font-semibold tracking-[-0.01em]', t.text)}>Account settings</p>
        <div className="mt-3 grid gap-2">
          {rows.map(([k, v]) => (
            <div key={k} className={cn('flex items-center justify-between gap-3 rounded-[9px] px-3 py-2 text-[13px]', t.field)}>
              <span className={t.muted}>{k}</span>
              <span className={cn('truncate', t.text)}>{v}</span>
            </div>
          ))}
        </div>
        <div className={cn('mt-4 flex justify-end border-t pt-3', t.line)}>
          <span className={cn('rounded-[9px] px-3 py-1.5 text-[13px] font-medium', t.button)}>Save changes</span>
        </div>
      </div>
    </div>
  );
}

interface StageProps {
  tone: PageTone;
  position: Position;
  onPick: (position: Position) => void;
  /** The element the toaster portals into (see use-stage-toaster). */
  targetRef: React.RefObject<HTMLDivElement | null>;
  /** Hidden while the Code view covers the stage (keeps the toaster mounted). */
  hidden: boolean;
}

/**
 * The preview: app screen, six drop spots (the current position's spot is left out, its toast is there) and the toast
 * target on top. The spots are mouse shortcuts only; the inspector's Position grid is the keyboard path, so they stay
 * out of the tab order and the accessibility tree. Returns the stage element.
 */
export function Stage({ tone, position, onPick, targetRef, hidden }: StageProps) {
  const t = TONE[tone];
  return (
    <div
      className={cn('relative min-h-0 overflow-hidden rounded-[16px] [grid-area:1/1]', hidden && 'invisible')}
      {...(tone === 'dark' && { 'data-dark-surface': '' })}
    >
      <AppScreen tone={tone} />
      {POSITIONS.filter((p) => p.id !== position).map((p) => (
        <button
          key={p.id}
          type="button"
          tabIndex={-1}
          aria-hidden
          title={`Move toasts to ${p.label.toLowerCase()}`}
          onClick={() => onPick(p.id)}
          className={cn(
            'group absolute grid h-11 w-[min(220px,30%)] cursor-pointer place-items-center rounded-full border border-dashed text-[12px] transition-colors duration-(--t-out) ease-hover max-sm:h-8',
            SPOT[p.id],
            t.spot,
          )}
        >
          <span className="truncate px-2 opacity-0 transition-opacity duration-(--t-out) group-hover:opacity-100 max-sm:hidden">{p.label}</span>
        </button>
      ))}
      <div ref={targetRef} data-toast-stage className="pointer-events-none absolute inset-0 [--stage-toast-top:16px]" />
    </div>
  );
}
