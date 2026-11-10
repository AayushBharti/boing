'use client';

import { useEffect, useRef, useState } from 'react';
import { type Position, toast } from 'react-boing';
import { rovingIndex } from '@/components/site/rail';
import { SITE_POSITION } from '@/components/toaster';
import { cancelToasterMove, moveToaster } from '@/lib/move-toaster';
import { cn } from '@/lib/cn';
import { stopDemo } from './demos';

/** The six toaster positions in grid order (top row, then bottom row), with their accessible names. */
const POSITIONS: readonly { id: Position; label: string }[] = [
  { id: 'top-left', label: 'Top left' },
  { id: 'top-center', label: 'Top center' },
  { id: 'top-right', label: 'Top right' },
  { id: 'bottom-left', label: 'Bottom left' },
  { id: 'bottom-center', label: 'Bottom center' },
  { id: 'bottom-right', label: 'Bottom right' },
];

/** Where the mini toast sits inside a cell, mirroring the position on the screen. */
const ALIGN: Record<Position, string> = {
  'top-left': 'items-start justify-start',
  'top-center': 'items-start justify-center',
  'top-right': 'items-start justify-end',
  'bottom-left': 'items-end justify-start',
  'bottom-center': 'items-end justify-center',
  'bottom-right': 'items-end justify-end',
};

/**
 * Art for the "any corner" feature row: a miniature screen split into six cells, one per toaster position, and the
 * `<Toaster position="…" />` line for the selected one. Picking a cell moves this page's real toaster there and shows
 * a toast, so the move is visible. A `role="radiogroup"` with roving focus (arrow keys, Home, End). On unmount it
 * restores SITE_POSITION. Returns the art.
 */
export function PositionArt() {
  const [position, setPosition] = useState<Position>(SITE_POSITION);
  const group = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      cancelToasterMove();
      toast.dismiss();
      toast.configure({ position: SITE_POSITION });
    },
    [],
  );

  /** Moves the page's toaster to `next` (open toasts leave first, so none jumps across) and shows a toast there. Returns nothing. */
  function move(next: Position) {
    const label = POSITIONS.find((p) => p.id === next)?.label ?? '';
    setPosition(next);
    stopDemo();
    moveToaster(next, () => void toast.success(`Moved to ${label.toLowerCase()}`));
  }

  /** Arrow/Home/End handling: selects and focuses the target cell. Returns nothing. */
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const next = rovingIndex(
      event.key,
      POSITIONS.findIndex((p) => p.id === position),
      POSITIONS.length - 1,
    );
    const target = next === undefined ? undefined : POSITIONS[next];
    if (!target) {
      return;
    }
    event.preventDefault();
    move(target.id);
    group.current?.querySelector<HTMLElement>(`[data-position="${target.id}"]`)?.focus();
  }

  return (
    <div className="mx-auto grid w-full max-w-[380px] gap-4">
      <div className="overflow-hidden rounded-[14px] bg-white shadow-[0_24px_50px_-24px_rgb(15_45_130/0.45),0_0_0_1px_rgb(5_10_23/0.06)]">
        <div aria-hidden className="flex h-7 items-center gap-1.5 border-b border-ink/[0.06] px-3">
          <span className="size-2 rounded-full bg-ink/15" />
          <span className="size-2 rounded-full bg-ink/15" />
          <span className="size-2 rounded-full bg-ink/15" />
        </div>
        <div
          ref={group}
          role="radiogroup"
          aria-label="Toast position"
          onKeyDown={onKeyDown}
          className="grid aspect-[16/9] grid-cols-3 grid-rows-2 gap-1.5 p-2"
        >
          {POSITIONS.map((p) => {
            const selected = p.id === position;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={p.label}
                data-position={p.id}
                tabIndex={selected ? 0 : -1}
                onClick={() => move(p.id)}
                className={cn(
                  'group flex cursor-pointer rounded-[10px] border border-dashed p-2 transition-colors duration-(--t-out) ease-hover',
                  selected ? 'border-transparent' : 'border-ink/[0.12] hover:border-blue/50 hover:bg-blue/[0.05]',
                  ALIGN[p.id],
                )}
              >
                {selected ? (
                  <span className="flex h-6 items-center gap-1.5 rounded-full bg-ink pr-3 pl-1.5 shadow-[0_8px_16px_-8px_rgb(5_10_23/0.7)]">
                    <span className="size-3 rounded-full bg-[#3ecf8e]" />
                    <span className="h-1.5 w-8 rounded-full bg-white/70" />
                  </span>
                ) : (
                  <span className="h-6 w-16 rounded-full border border-dashed border-ink/20 transition-colors duration-(--t-out) group-hover:border-blue/60 group-hover:bg-blue/10" />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <p className="flex items-center justify-center gap-1.5 text-[13px] font-medium text-ink/60">
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
          <path d="M3 2l9.5 5-4.2 1.1L6.6 12z" fill="currentColor" />
        </svg>
        Click a spot to move this page’s toasts
      </p>
      <code className="-mt-2 justify-self-center rounded-[10px] bg-white/70 px-3 py-1.5 font-mono text-[13px] text-ink ring-1 ring-ink/[0.06]">
        {`<Toaster position="${position}" />`}
      </code>
    </div>
  );
}
