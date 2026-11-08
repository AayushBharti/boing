/** Keyboard skip link to `#main`, hidden above the viewport until focused. Returns an anchor. */
export function SkipLink({ children = 'Skip to content' }: { children?: string }) {
  return (
    <a className="fixed start-3 -top-16 z-60 rounded-btn bg-ink px-3.5 py-2 text-[14px] text-white no-underline focus:top-3" href="#main">
      {children}
    </a>
  );
}
