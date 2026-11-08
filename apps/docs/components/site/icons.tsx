/** Shared inline icons for the site. All are decorative (`aria-hidden`) and draw in currentColor. */
import { cn } from '@/lib/cn';

/** Copy glyph paths: two overlapping rounded squares on a 16px grid. Returns svg children. */
function CopyPaths() {
  return (
    <>
      <rect x="5.25" y="5.25" width="8" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.75 3.5V3.25a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h.25" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </>
  );
}

/** Check glyph path shown after a successful copy. Returns svg children. */
function CheckPath() {
  return <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />;
}

const SWAP = 'col-start-1 row-start-1 transition-[opacity,scale] duration-150 ease-hover motion-reduce:transition-none';

/**
 * Copy icon that swaps to a check (scale .6 → 1 over .15s) while `copied`. `className` sizes both glyphs (e.g. size-4).
 * Returns a grid span stacking the two svgs.
 */
export function CopySwapIcon({ copied, className = 'size-3.5' }: { copied: boolean; className?: string }) {
  return (
    <span aria-hidden className="grid shrink-0">
      <svg viewBox="0 0 16 16" className={cn(SWAP, className, copied ? 'scale-60 opacity-0' : 'scale-100 opacity-100')}>
        <CopyPaths />
      </svg>
      <svg viewBox="0 0 16 16" className={cn(SWAP, className, copied ? 'scale-100 opacity-100' : 'scale-60 opacity-0')}>
        <CheckPath />
      </svg>
    </span>
  );
}

/** Down chevron for disclosures; pass rotation/colour classes in `className`. Returns an svg. */
export function Chevron({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn('size-4 shrink-0', className)}>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Right arrow used in links and buttons; nudges 3px right when its `group` parent is hovered. Returns an svg. */
export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn('size-3.5 shrink-0 transition-[translate] duration-200 ease-hover group-hover:translate-x-[3px]', className)}>
      <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Filled open book, the 18px kicker mark for the docs and guide page heads. Returns an svg. */
export function BookIcon() {
  return (
    <svg aria-hidden viewBox="0 0 18 18" className="size-[18px] shrink-0">
      <path
        fill="currentColor"
        d="M2 3.6c0-.6.5-1.1 1.1-1.1 2.3 0 4 .5 5.4 1.6v11.3C7.1 14.3 5.4 13.8 3.1 13.8c-.6 0-1.1-.5-1.1-1.1V3.6Zm14 0c0-.6-.5-1.1-1.1-1.1-2.3 0-4 .5-5.4 1.6v11.3c1.4-1.1 3.1-1.6 5.4-1.6.6 0 1.1-.5 1.1-1.1V3.6Z"
      />
    </svg>
  );
}

/** Filled slider mark, the 18px kicker for the playground page head. Returns an svg. */
export function SliderIcon() {
  return (
    <svg aria-hidden viewBox="0 0 18 18" className="size-[18px] shrink-0">
      <rect width="18" height="18" rx="5" fill="currentColor" />
      <path d="M4.5 6.5h9M4.5 11.5h9" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      <circle cx="7" cy="6.5" r="1.9" fill="#fff" />
      <circle cx="11.5" cy="11.5" r="1.9" fill="#fff" />
    </svg>
  );
}
