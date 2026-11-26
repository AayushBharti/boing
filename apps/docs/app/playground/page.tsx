import type { Metadata } from 'next';
import Link from 'next/link';
import { Playground } from '@/components/playground/Playground';
import { CONTAINER } from '@/components/site/prose';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { SkipLink } from '@/components/site/SkipLink';
import { ogImagePath } from '@/lib/og';
import { cn } from '@/lib/cn';

const TITLE = 'Toast playground: style and copy Boing toast CSS';
const DESCRIPTION = 'Try ready-made Boing toast styles, change colors, shape, motion and icon, then copy the CSS and code.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/playground/' },
  openGraph: { type: 'website', title: TITLE, description: DESCRIPTION, url: '/playground/', images: [ogImagePath('playground')] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [ogImagePath('playground')] },
};

/** Playground page: skip link, light nav, a one-line head (h1, intro, related links), the workbench, footer. */
export default function Page() {
  return (
    <div className="min-h-dvh text-ink">
      <SkipLink>Skip to playground</SkipLink>
      <SiteNav tone="light" />
      <main id="main" className={cn(CONTAINER, 'pt-[112px] pb-16 max-sm:pt-[96px]')}>
        <header className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="grid gap-1">
            <h1 className="m-0 text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">Playground</h1>
            <p className="m-0 text-[15px] text-text-2">Style a toast, try every option, then copy the code.</p>
          </div>
          <nav aria-label="Related" className="flex gap-5 text-[14px] font-medium">
            <Link href="/docs/" className="text-ink underline-offset-4 hover:underline">
              Docs
            </Link>
            <Link href="/react-toast-animation/" className="text-ink underline-offset-4 hover:underline">
              Animation guide
            </Link>
          </nav>
        </header>
        <Playground />
      </main>
      <SiteFooter />
    </div>
  );
}
