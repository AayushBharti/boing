'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Chevron } from '@/components/site/icons';
import { useScrollFrame } from '@/lib/motion';
import { cn } from '@/lib/cn';

export interface TocItem {
  id: string;
  label: string;
}

/** A run of links, optionally under a small heading ("Get started"). */
export interface TocGroup {
  label?: string;
  items: TocItem[];
}

/** The reading line sits this far below --nav-clear (where anchor jumps land headings), so a heading just jumped to counts as passed. */
const LINE_SLACK = 20;

interface SectionTop {
  id: string;
  /** Page offset of the element's top edge, in px. */
  top: number;
}

/**
 * Tracks which of `ids` is being read: the last whose element's top has passed the reading line (--nav-clear + 20px
 * from the viewport top), or the last id once the page is scrolled to the bottom, else the first. Element offsets are
 * measured on mount, whenever the body resizes and once fonts load, so each scroll frame only compares numbers.
 * Returns that id ('' when `ids` is empty).
 */
export function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '');
  const key = ids.join(' ');
  const tops = useRef<SectionTop[]>([]);
  const line = useRef(0);
  const maxScroll = useRef(Number.POSITIVE_INFINITY);

  /** Picks the current id for scroll position `y` from the cached offsets. Returns nothing. */
  const update = (y: number) => {
    const list = tops.current;
    let current = list[0]?.id ?? '';
    for (const { id, top } of list) {
      if (top - y <= line.current) {
        current = id;
      }
    }
    const last = list.at(-1);
    if (last && y >= maxScroll.current - 2) {
      current = last.id;
    }
    setActive((prev) => (prev === current ? prev : current));
  };

  useEffect(() => {
    const list = key ? key.split(' ') : [];
    let live = true;
    /** Caches each section's page offset, the reading line and the maximum scroll. Returns nothing. */
    const measure = () => {
      const y = window.scrollY;
      const root = document.documentElement;
      line.current = (Number.parseFloat(getComputedStyle(root).getPropertyValue('--nav-clear')) || 0) + LINE_SLACK;
      maxScroll.current = root.scrollHeight - window.innerHeight;
      tops.current = list.flatMap((id) => {
        const el = document.getElementById(id);
        return el ? [{ id, top: el.getBoundingClientRect().top + y }] : [];
      });
      update(y);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
    // update only touches refs and the stable setActive, so the first render's copy is current
  }, [key]);

  useScrollFrame(update);

  return active;
}

const LINK =
  'relative flex min-h-7 items-center py-1 ps-4 text-[14px] leading-[1.35] text-text-2 no-underline transition-colors duration-(--t-out) ease-hover hover:text-ink ' +
  'before:absolute before:inset-y-1 before:-start-px before:w-0.5 before:rounded-full before:bg-blue before:opacity-0 before:transition-opacity before:duration-(--t-out) ' +
  'aria-[current=location]:text-ink aria-[current=location]:before:opacity-100 motion-reduce:transition-none motion-reduce:before:transition-none max-lg:min-h-9';

interface TocProps {
  groups: TocGroup[];
  /**
   * Every id that can be "current", in page order. Defaults to the linked ids; pass more (e.g. a sub-heading with no
   * link) so reading that part marks nothing instead of the section above it.
   */
  sectionIds?: string[];
  /** Grid placement from the page. */
  className?: string;
}

/**
 * "On this page" (DESIGN.md §4): a sticky right rail from 1024px, a collapsible disclosure above the content below it
 * (open until hydrated, so it works without JS). Marks the section being read with ink text and a 2px blue bar.
 * Returns an aside, or null when there are no links.
 */
export function Toc({ groups, sectionIds, className = '' }: TocProps) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const navId = useId();
  const links = groups.flatMap((g) => g.items);
  const current = useActiveSection(sectionIds ?? links.map((l) => l.id));

  useEffect(() => setReady(true), []);

  if (links.length === 0) {
    return null;
  }
  const hint = links.find((l) => l.id === current)?.label;

  return (
    <aside
      data-lenis-prevent
      className={cn('lg:sticky lg:top-(--nav-clear) lg:max-h-[calc(100dvh-var(--nav-clear)-24px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain', className)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={navId}
        hidden={!ready}
        onClick={() => setOpen((o) => !o)}
        className="group btn-press flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-btn bg-white px-4 text-start text-[15px] text-ink shadow-card lg:hidden!"
      >
        <span className="font-medium">On this page</span>
        {hint && <span className="min-w-0 flex-1 truncate text-text-2">{hint}</span>}
        <Chevron className="ms-auto text-text-2 transition-[rotate] duration-200 ease-hover group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      </button>
      <nav
        id={navId}
        aria-label="On this page"
        className={cn('grid gap-5 max-lg:mt-2 max-lg:rounded-card max-lg:bg-white max-lg:p-5 max-lg:shadow-card', ready && !open && 'max-lg:hidden')}
      >
        <p className="m-0 text-[13px] text-text-2 max-lg:hidden">On this page</p>
        {groups.map((group, i) => (
          <div key={group.label ?? i} className="grid gap-1.5">
            {group.label && <p className="m-0 text-[13px] font-medium text-ink">{group.label}</p>}
            <ul className="m-0 grid list-none border-s border-line p-0">
              {group.items.map(({ id, label }) => (
                <li key={id}>
                  <a href={`#${id}`} className={LINK} aria-current={current === id ? 'location' : undefined} onClick={() => setOpen(false)}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
