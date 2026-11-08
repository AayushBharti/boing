import Link from 'next/link';
import { InstallButton } from '@/components/site/InstallButton';
import { GUTTER } from '@/components/site/prose';
import { Sunrise } from '@/components/site/Sunrise';
import { AUTHOR, REPO_URL } from '@/lib/site';
import { cn } from '@/lib/cn';

interface FooterLink {
  href: string;
  label: string;
  external?: boolean;
}

const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Resources',
    links: [
      { href: '/docs/', label: 'Documentation' },
      { href: '/playground/', label: 'Playground' },
      { href: '/react-toast/', label: 'Guides' },
      { href: '/react-toast-animation/', label: 'Animation guide' },
    ],
  },
  {
    title: 'Project',
    links: [
      { href: REPO_URL, label: 'GitHub', external: true },
      { href: 'https://www.npmjs.com/package/react-boing', label: 'npm', external: true },
      { href: LICENSE_URL, label: 'MIT license', external: true },
    ],
  },
];

const LINK =
  'inline-flex h-9 items-center text-[15px] text-on-dark-2 no-underline transition-colors duration-(--t-out) ease-hover hover:text-on-dark hover:duration-(--t-in)';
const NOTE_LINK =
  'text-[rgb(225_234_255/0.86)] underline decoration-white/30 underline-offset-[0.2em] transition-colors duration-(--t-out) hover:text-on-dark hover:decoration-white/70';

/** Renders a footer link as a Next Link (internal) or a new-tab anchor (external). Returns the link element. */
function FooterAnchor({ link, className }: { link: FooterLink; className: string }) {
  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={className}>
        {link.label}
      </a>
    );
  }
  return (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

/**
 * Site footer on every page: "Install Boing" with the copyable command, Resources/Project link columns, credits and
 * licence, and the "boing" sunrise wordmark (only the descender cropped by the footer's bottom edge). At least one viewport tall; the spare
 * height goes 1 : 2 : 4 above the columns, the notes and the wordmark. Returns a footer element.
 */
export function SiteFooter() {
  return (
    <footer className={cn('relative grid min-h-svh grid-rows-[minmax(0,1fr)_auto_minmax(64px,2fr)_auto_minmax(64px,4fr)_auto] overflow-hidden bg-ink-deep', GUTTER, 'pt-28 text-[16px] leading-normal text-on-dark-2')}>
      <div className="row-start-2 mx-auto grid w-full max-w-[1080px] grid-cols-2 gap-x-28 gap-y-12 max-sm:gap-x-6 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="col-span-2 md:col-span-1">
          <h2 className="text-[clamp(40px,4.4vw,56px)] leading-[1.04] font-[580] tracking-[-0.045em] text-on-dark">Install Boing</h2>
          <p className="mt-3 mb-[22px]">Run this in your project’s terminal.</p>
          <InstallButton tone="light" />
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-labelledby={`footer-${column.title.toLowerCase()}`}>
            <h3 id={`footer-${column.title.toLowerCase()}`} className="text-[15px] leading-normal font-semibold text-on-dark">
              {column.title}
            </h3>
            <ul className="mt-2.5">
              {column.links.map((link) => (
                <li key={link.href}>
                  <FooterAnchor link={link} className={LINK} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="row-start-4 mx-auto grid w-full max-w-[1080px] gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-[14px] leading-[1.6] sm:grid-cols-[1fr_auto]">
        <p>
          Made by{' '}
          <a href={AUTHOR.url} target="_blank" rel="noreferrer" className={NOTE_LINK}>
            {AUTHOR.name}
          </a>
          .
        </p>
        <p className="flex flex-wrap gap-x-5">
          <span>© 2026 Boing</span>
          <a href={LICENSE_URL} target="_blank" rel="noreferrer" className={NOTE_LINK}>
            MIT license
          </a>
        </p>
      </div>
      <Sunrise />
    </footer>
  );
}
