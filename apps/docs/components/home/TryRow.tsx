'use client';

import { useEffect } from 'react';
import { DEMOS, runDemo, stopDemo } from './demos';

/**
 * The hero's "Try it" row: one quiet chip per demo, each firing a real toast on the page. Stops any running demo when
 * the page unmounts. Returns the row.
 */
export function TryRow() {
  useEffect(() => stopDemo, []);

  return (
    <div role="group" aria-label="Try a toast" className="flex max-w-full flex-wrap items-center justify-center gap-x-1 gap-y-1 max-sm:mx-auto max-sm:max-w-[300px]">
      <span className="mr-2 text-[14px] font-medium text-white/60 max-sm:w-full max-sm:mr-0">Try it</span>
      {DEMOS.map((demo) => (
        <button
          key={demo.id}
          type="button"
          onClick={() => runDemo(demo.id)}
          className="btn-press inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[14px] font-medium text-white/80 transition-colors duration-(--t-out) ease-hover hover:bg-white/10 hover:text-white"
        >
          <span aria-hidden className="size-2 rounded-full" style={{ background: demo.dot }} />
          {demo.label}
        </button>
      ))}
    </div>
  );
}
