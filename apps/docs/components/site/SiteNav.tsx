'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { Logo } from '@/components/brand/Logo';
import { useScrollFrame } from '@/lib/motion';
import { PAGES } from '@/lib/pages';
import { REPO_URL } from '@/lib/site';
import { cn } from '@/lib/cn';

const LINKS = [
  { href: '/docs/', label: 'Docs' },
  { href: '/playground/', label: 'Playground' },
  { href: '/react-toast/', label: 'Guides' },
] as const;

/** Nav top offset + height: the nav's bottom edge, used to decide when it has left the hero. */
const NAV_BOTTOM = 18 + 50;
/** Scrolling down past this many px tucks the nav away. */
const TUCK_AFTER = 120;

/** GitHub mark (Octicon path). Returns an svg. */
function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  );
}

/** Guide article paths: every registered page that is not home, docs or the playground. */
const GUIDE_PATHS = new Set(PAGES.map((p) => p.path).filter((path) => !['/', '/docs/', '/playground/'].includes(path)));

/** True when `href` is the current section: the page itself, or any guide for the Guides link. Returns a boolean. */
function isActive(pathname: string, href: string): boolean {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return href === '/react-toast/' ? GUIDE_PATHS.has(path) : path === href;
}

const LINK =
  'relative inline-flex min-h-8 items-center px-3 text-[14px] font-medium no-underline transition-colors duration-(--t-out) ease-hover ' +
  'text-white/86 hover:text-white group-data-[tone=light]/nav:text-ink/75 group-data-[tone=light]/nav:hover:text-ink aria-[current=page]:text-white group-data-[tone=light]/nav:aria-[current=page]:text-ink ' +
  'after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out-expo hover:after:origin-left hover:after:scale-x-100 aria-[current=page]:after:scale-x-100 motion-reduce:after:transition-none';

const GITHUB =
  'btn-press inline-flex h-[34px] items-center gap-2 rounded-btn px-3 text-[14px] font-medium no-underline ' +
  'bg-white text-ink hover:bg-sunk-hover group-data-[tone=light]/nav:bg-ink group-data-[tone=light]/nav:text-white group-data-[tone=light]/nav:hover:bg-ink-hover';

/**
 * Floating site nav (DESIGN.md §2): logo · Docs/Playground/Guides · GitHub. `tone="dark"` starts as glass over a dark
 * hero (`[data-hero]`) and turns light once its bottom edge passes the hero; `tone="light"` is always light. Tucks away
 * while scrolling down past 120px (never with the menu open or focus inside). Under 720px the links move into a menu.
 * Returns the fixed header element.
 */
export function SiteNav({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const pathname = usePathname() ?? '/';
  const header = useRef<HTMLElement>(null);
  const lastY = useRef(0);
  const [light, setLight] = useState(tone === 'light');
  const [tucked, setTucked] = useState(false);
  const [open, setOpen] = useState(false);
  const menuId = useId();

  // Dark tone: watch the hero with the nav's footprint cut off the top of the root, so the observer fires only when the
  // hero's bottom edge crosses the nav's bottom edge (no layout reads per frame). No hero on the page = light.
  useEffect(() => {
    if (tone !== 'dark') {
      return;
    }
    const hero = document.querySelector<HTMLElement>('[data-hero]');
    if (!hero) {
      setLight(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) {
          setLight(!entry.isIntersecting);
        }
      },
      { rootMargin: `-${NAV_BOTTOM}px 0px 0px 0px` },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, [tone]);

  useScrollFrame((y) => {
    const delta = y - lastY.current;
    if (Math.abs(delta) < 4) {
      return;
    }
    lastY.current = y;
    const focusInside = header.current?.contains(document.activeElement) ?? false;
    if (delta > 0 && y > TUCK_AFTER && !open && !focusInside) {
      setTucked(true);
    } else if (delta < 0) {
      setTucked(false);
    }
  });

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }
    setTucked(false);
    /** Closes the menu on Escape or a pointer press outside the nav. Returns nothing. */
    const close = (event: KeyboardEvent | PointerEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !header.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [open]);

  return (
    <header
      ref={header}
      data-tone={light ? 'light' : 'dark'}
      data-tucked={tucked || undefined}
      onFocus={() => setTucked(false)}
      className="group/nav fixed inset-x-0 top-[18px] z-50 mx-auto h-[50px] w-[min(720px,calc(100%-32px))] transition-[translate] duration-[.36s] ease-out-expo data-tucked:translate-y-[calc(-100%-44px)] data-tucked:duration-[.28s] data-tucked:ease-in-out motion-reduce:transition-none"
    >
      {/* Two backgrounds cross-fade (.35s) instead of transitioning one, so glass and solid never mix muddily. */}
      <div aria-hidden className="absolute inset-0 rounded-nav backdrop-blur-[14px] backdrop-saturate-[1.4]" />
      <div
        aria-hidden
        className="absolute inset-0 rounded-nav bg-[linear-gradient(rgb(255_255_255/0.1),rgb(255_255_255/0.02)),rgb(5_10_23/0.38)] shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_0_0_1px_rgb(255_255_255/0.06)] transition-opacity duration-[.35s] group-data-[tone=light]/nav:opacity-0"
      />
      <div aria-hidden className="absolute inset-0 rounded-nav bg-white/74 opacity-0 shadow-lift transition-opacity duration-[.35s] group-data-[tone=light]/nav:opacity-100" />

      <div className="relative grid h-full grid-cols-[1fr_auto_1fr] items-center gap-2 pr-2 pl-4">
        <Logo className="justify-self-start text-white transition-colors duration-[.35s] group-data-[tone=light]/nav:text-ink" />

        <nav aria-label="Main" className="max-[719px]:hidden">
          <ul className="flex items-center">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={LINK} aria-current={isActive(pathname, link.href) ? 'page' : undefined}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-start-3 flex items-center gap-1.5 justify-self-end">
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={GITHUB}>
            <GitHubIcon />
            GitHub
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
            className="grid size-9 cursor-pointer place-items-center rounded-btn text-white transition-colors duration-(--t-out) hover:bg-white/10 min-[720px]:hidden group-data-[tone=light]/nav:text-ink group-data-[tone=light]/nav:hover:bg-ink/6"
          >
            <span aria-hidden className="relative block h-3 w-4">
              <span className={cn('absolute left-0 h-[1.5px] w-4 rounded-full bg-current transition-[top,rotate] duration-200 ease-hover motion-reduce:transition-none', open ? 'top-[5px] rotate-45' : 'top-0.5')} />
              <span className={cn('absolute left-0 h-[1.5px] w-4 rounded-full bg-current transition-[top,rotate] duration-200 ease-hover motion-reduce:transition-none', open ? 'top-[5px] -rotate-45' : 'top-2')} />
            </span>
          </button>
        </div>
      </div>

      <nav
        id={menuId}
        aria-label="Main"
        className={cn('absolute inset-x-0 top-[calc(100%+8px)] rounded-nav bg-white p-2 shadow-lift transition-[opacity,translate,visibility] duration-[.12s] ease-hover min-[720px]:hidden motion-reduce:transition-none', open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1.5 opacity-0')}
      >
        <ul className="grid">
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className="flex min-h-11 items-center rounded-btn px-3 text-[15px] font-medium text-ink no-underline transition-colors duration-(--t-out) hover:bg-sunk aria-[current=page]:bg-sunk"
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
