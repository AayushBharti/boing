'use client';

import { type ReactNode, useRef } from 'react';
import { type ExampleName, runExample } from '@/components/docs/examples';
import { CopySwapIcon } from '@/components/site/icons';
import { useCopy } from '@/lib/clipboard';
import { toastCopy } from '@/lib/copy-toast';
import { cn } from '@/lib/cn';

/** The copy toast (lib/copy-toast): the code is selected when the clipboard is refused. */
const COPY_TOAST = { copied: 'Code copied', failHint: 'The code is selected. Press Ctrl+C or ⌘C.' };

/** Body styles for the `<pre>` passed in as children: 13.5px/1.65 Google Sans Code, scrolling sideways inside the block. */
const PRE =
  '[&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:overscroll-x-contain [&_pre]:px-[18px] [&_pre]:pt-4 [&_pre]:pb-[18px] [&_pre]:font-mono [&_pre]:text-[13.5px]/[1.65] [&_pre]:tracking-normal [&_pre]:text-[rgb(235_242_255/0.92)] [&_pre]:[scrollbar-color:rgb(255_255_255/0.22)_transparent] [&_pre]:[tab-size:2]';

interface CodeBlockProps {
  /** Top-bar label, e.g. "Terminal" or "app/layout.tsx". */
  label: string;
  /** The code as a `<pre>` (passed through untouched); its text is what Copy copies. */
  children: ReactNode;
  /** Names a docs example to add a Run button that shows it as real toasts. */
  run?: ExampleName;
  /** Extra classes for the frame, e.g. margins or a shadow. */
  className?: string;
}

/**
 * Dark code frame (DESIGN.md §4): radius 16, a 36px top bar with `label`, an optional Run button and a Copy button, then
 * the `<pre>` from `children`. Copy reads the rendered pre's text, swaps its icon for a check and shows the result as a toast (lib/copy-toast);
 * when the clipboard is refused it selects the code so it can be copied by hand. Returns a div.
 */
export function CodeBlock({ label, children, run, className = '' }: CodeBlockProps) {
  const root = useRef<HTMLDivElement>(null);
  const pre = () => root.current?.querySelector('pre');
  const { status, copy } = useCopy(() => pre()?.textContent ?? '', { selectOnFail: pre });
  const copied = status === 'copied';

  return (
    <div ref={root} data-dark-surface className={cn('min-w-0 overflow-hidden rounded-[16px] bg-ink-deep', PRE, className)}>
      <div className="flex h-9 items-center gap-2 border-b border-white/[0.07] ps-[18px] pe-1.5">
        <span className="me-auto truncate text-[12px] text-white/55">{label}</span>
        {run && (
          <button
            type="button"
            className="btn-press relative inline-flex h-6 cursor-pointer items-center rounded-md bg-white px-2.5 text-[12px] font-medium text-ink shadow-ring before:absolute before:-inset-x-1 before:-inset-y-1.5 hover:bg-sunk-hover"
            onClick={() => runExample(run)}
          >
            Run
          </button>
        )}
        <button
          type="button"
          onClick={async () => toastCopy(await copy(), COPY_TOAST)}
          className="relative inline-flex h-7 min-w-[72px] cursor-pointer items-center gap-1.5 rounded-[8px] px-2 text-[12px] text-white/70 transition-colors duration-(--t-out) ease-hover before:absolute before:-inset-x-1 before:-inset-y-1 hover:bg-white/[0.08] hover:text-white"
        >
          <CopySwapIcon copied={copied} />
          {copied ? 'Copied' : status === 'failed' ? 'Selected' : 'Copy'}
        </button>
      </div>
      {children}
    </div>
  );
}
