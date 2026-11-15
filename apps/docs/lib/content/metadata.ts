import type { Metadata } from 'next';
import { ogImagePath } from '../og';
import { PAGES } from '../pages';
import { SITE_NAME } from '../site';
import { markdownPath } from './define';
import type { ContentPage } from './types';

/**
 * Page metadata for a content page: registry title, description, canonical URL, the markdown alternate
 * (`<link rel="alternate" type="text/markdown">`), Open Graph article and Twitter card. Returns Next Metadata.
 */
export function contentMetadata(page: ContentPage): Metadata {
  const { title, description, path } = page;
  const slug = PAGES.find((p) => p.path === path)?.slug ?? 'home';
  const images = [ogImagePath(slug)];
  return {
    title,
    description,
    alternates: { canonical: path, types: { 'text/markdown': markdownPath(page) } },
    openGraph: { type: 'article', siteName: SITE_NAME, title, description, url: path, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
