import type { Metadata, Viewport } from 'next';
import { Google_Sans_Code, Google_Sans_Flex } from 'next/font/google';
import { SmoothScroll } from '@/components/site/SmoothScroll';
import { Toaster } from '@/components/toaster';
import { BRAND } from '@/lib/brand';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';
import { cn } from '@/lib/cn';

// Named --font-gsf (not --font-sans) so the @theme --font-sans in globals.css can wrap it with fallbacks without a cycle.
// The ROND (roundness) axis must be in the loaded file; globals.css sets ROND 100 on html so every glyph is rounded.
const sans = Google_Sans_Flex({ subsets: ['latin'], weight: 'variable', axes: ['ROND'], variable: '--font-gsf', display: 'swap' });
const mono = Google_Sans_Code({ subsets: ['latin'], variable: '--font-gsc', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Boing: animated spring toasts for React', template: '%s' },
  description: 'A React toast library with real spring physics. One toast springs, squashes and morphs in place. Zero dependencies.',
  openGraph: { type: 'website', siteName: SITE_NAME },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: BRAND.inkDeep };

/** Root layout: fonts, page-wide smooth scrolling and one Toaster for every page. Returns the html document. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(sans.variable, mono.variable)}>
      <body>
        <SmoothScroll />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
