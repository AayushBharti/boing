import Link from 'next/link';
import { Arrow } from './icons';
import { cn } from '@/lib/cn';

type Skin = 'light' | 'dark' | 'dawn';

const SKINS: Record<Skin, string> = {
  light: 'bg-[linear-gradient(180deg,#c4d6ff_0%,#dfe8ff_55%,#f1f5ff_100%)] text-ink',
  dark: 'bg-[radial-gradient(70%_60%_at_50%_100%,rgb(31_91_255/0.55),transparent_70%),linear-gradient(180deg,var(--color-ink-2),var(--color-ink-deep))] text-white',
  dawn: 'bg-[linear-gradient(180deg,#eef3ff_0%,#cfdcff_55%,#a9c2ff_100%)] text-ink',
};

interface FeatureProps {
  title: string;
  /** Body copy (15px), rendered under the h3. */
  children: React.ReactNode;
  /** Visual for the art panel (a live demo, a diagram), centred in it. */
  art: React.ReactNode;
  skin?: Skin;
  /** Puts the art on the right instead of the left (from 768px up). */
  reverse?: boolean;
  /** Extra control under the body, e.g. a runnable code line. */
  action?: React.ReactNode;
  link?: { href: string; label: string };
  id?: string;
  className?: string;
}

/** Faint guide lines and two concentric rings drawn behind the light skin's art. Returns a decorative layer. */
function LightGuides() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/70" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-white/70" />
      <div className="absolute top-1/2 left-1/2 aspect-square w-[44%] -translate-1/2 rounded-full border border-white/80" />
      <div className="absolute top-1/2 left-1/2 aspect-square w-[72%] -translate-1/2 rounded-full border border-white/60" />
    </div>
  );
}

/**
 * Feature row: a white card (radius 24, padding 5) with an art panel in one of three skins beside an h3, body, an
 * optional action and an optional arrow link. Stacks under 768px. Returns an article element.
 */
export function Feature({ title, children, art, skin = 'light', reverse = false, action, link, id, className = '' }: FeatureProps) {
  return (
    <article id={id} className={cn('grid min-h-80 grid-cols-[minmax(0,1fr)] gap-[5px] rounded-card bg-white p-[5px] shadow-card md:grid-cols-2', className)}>
      <div className={cn('relative isolate grid min-h-60 place-items-center overflow-hidden rounded-art p-6', SKINS[skin], reverse && 'md:order-last')}>
        {skin === 'light' && <LightGuides />}
        <div className="relative w-full">{art}</div>
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-3 px-6 py-8 md:px-10">
        <h3 className="text-[24px] leading-tight font-medium tracking-[-0.02em] text-balance text-ink">{title}</h3>
        <div className="max-w-[46ch] text-[15px] leading-relaxed text-pretty text-text-2">{children}</div>
        {action}
        {link && (
          <Link href={link.href} className="group relative mt-1 inline-flex min-h-6 items-center gap-1.5 self-start text-[15px] before:absolute before:-inset-x-1 before:-inset-y-2.5 font-medium text-blue no-underline hover:text-ink">
            {link.label}
            <Arrow />
          </Link>
        )}
      </div>
    </article>
  );
}
