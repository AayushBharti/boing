'use client';

import { DEMOS, type DemoId, runDemo } from './demos';

/**
 * A feature row's code line, as a button: shows the call for demo `id` and runs it on the page when pressed. Returns
 * the button, or nothing for an unknown id.
 */
export function RunCode({ id }: { id: DemoId }) {
  const demo = DEMOS.find((d) => d.id === id);
  if (!demo) {
    return null;
  }
  return (
    <button
      type="button"
      onClick={() => runDemo(id)}
      aria-label={`Run ${demo.code}`}
      className="group btn-press mt-2 flex h-11 max-w-full min-w-0 cursor-pointer items-center gap-3 self-start rounded-[12px] bg-sunk pr-1.5 pl-3.5 font-mono text-[13px] text-ink transition-colors duration-(--t-out) ease-hover hover:bg-sunk-hover"
    >
      <span className="min-w-0 truncate">{demo.code}</span>
      <span className="flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] bg-white px-2.5 font-sans text-[13px] font-medium shadow-ring">
        <svg aria-hidden viewBox="0 0 16 16" className="ml-0.5 size-3">
          <path d="M4.5 3v10l8-5z" fill="currentColor" />
        </svg>
        Run
      </span>
    </button>
  );
}
