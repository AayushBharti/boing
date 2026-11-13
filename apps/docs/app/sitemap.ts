import type { MetadataRoute } from 'next';
import { PAGES } from '@/lib/pages';
import { SITE_URL } from '@/lib/site';

/** Every public page, for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${SITE_URL}${p.path}` }));
}
