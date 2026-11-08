'use client';

import { CopySwapIcon } from '@/components/site/icons';
import { useCopy } from '@/lib/clipboard';
import { toastCopy } from '@/lib/copy-toast';
import { cn } from '@/lib/cn';

interface InstallButtonProps {
  command?: string;
  /** 'dark' (default) = 48px ink button for the sky; 'light' = 48px pale button for the dark footer. Same height as ButtonLink. */
  tone?: 'dark' | 'light';
  className?: string;
}

/** Per-tone classes for the install button: the button, the `$` prompt and the copy cell. */
const INSTALL_TONE = {
  dark: {
    button: 'h-12 pr-1.5 shadow-[0_0_0_1px_rgb(255_255_255/0.22),0_24px_44px_-26px_rgb(15_45_130/0.34)] bg-[rgb(5_10_23/0.9)] pl-[18px] text-[14px] text-white hover:bg-[rgb(5_10_23/0.98)]',
    prompt: 'text-white/45',
    cell: 'bg-white/[0.08] text-white/80 group-hover:bg-white/15 group-hover:text-white',
  },
  light: {
    button: 'h-12 pr-1.5 bg-on-dark pl-[18px] text-[15px] text-ink hover:bg-white',
    prompt: 'text-text-2',
    cell: 'bg-code-bg text-ink/80 group-hover:bg-[rgb(5_10_23/0.1)] group-hover:text-ink',
  },
} as const;

/**
 * Pill showing `$ npm i react-boing`; clicking copies the command, swaps the copy icon for a check and shows a real
 * toast with the result (lib/copy-toast, which is also the screen-reader announcement). Returns the button.
 */
export function InstallButton({ command = 'npm i react-boing', tone = 'dark', className = '' }: InstallButtonProps) {
  const look = INSTALL_TONE[tone];
  const { status, copy } = useCopy(() => command);
  const copied = status === 'copied';
  return (
    <span className={cn('inline-flex max-w-full', className)}>
      <button
        type="button"
        onClick={async () => toastCopy(await copy(), { copied: 'Install command copied', failHint: `Select ${command} and copy it by hand.` })}
        aria-label={`Copy install command: ${command}`}
        className={cn('group btn-press inline-flex max-w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-btn font-mono', look.button)}
      >
        <span aria-hidden className={look.prompt}>$</span>
        <span className="truncate">{command}</span>
        <span aria-hidden className={cn('ml-1 grid size-9 shrink-0 place-items-center rounded-[7px] transition-[background-color] duration-(--t-out)', look.cell)}>
          <CopySwapIcon copied={copied} className="size-4" />
        </span>
      </button>
    </span>
  );
}
