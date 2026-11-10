import type { Metadata } from 'next';
import { Home } from '@/components/home/Home';
import { AUTHOR, REPO_URL, SITE_URL } from '@/lib/site';
import { jsonLdHtml } from '@/lib/jsonld';
import { ogImagePath } from '@/lib/og';

const TITLE = 'Boing: animated spring toasts for React';
const DESCRIPTION = 'A React toast library with real spring physics. One toast springs, squashes and morphs in place. Zero dependencies.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/', types: { 'text/markdown': '/index.md' } },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/', images: [ogImagePath('home')] },
  twitter: { title: TITLE, description: DESCRIPTION, images: [ogImagePath('home')] },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareSourceCode',
  name: 'Boing',
  description: DESCRIPTION,
  url: `${SITE_URL}/`,
  programmingLanguage: 'TypeScript',
  license: 'https://opensource.org/licenses/MIT',
  codeRepository: REPO_URL,
  author: { '@type': 'Person', ...AUTHOR },
  keywords: 'react toast, animated toast react, react toast animation, spring toast, toast notifications',
};

/** Home route: metadata, JSON-LD and the home page. */
export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Home />
    </>
  );
}
