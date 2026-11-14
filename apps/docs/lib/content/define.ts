import { PAGES } from '../pages';
import type { ContentPage, PageSource } from './types';

/** Longest meta description search engines show in full. */
export const MAX_DESCRIPTION = 155;

/**
 * Resolves a page source against the registry (lib/pages.ts): adds its `path` and `title`, defaults `heading` to the
 * title. Throws at build time when the slug is not registered, the description is too long, or two sections share an
 * id, so a broken page never ships. Returns the resolved page.
 */
export function definePage(source: PageSource): ContentPage {
  const entry = PAGES.find((p) => p.slug === source.slug);
  if (!entry) {
    throw new Error(`Content page "${source.slug}" is not in lib/pages.ts. Add a registry entry first.`);
  }
  if (source.description.length > MAX_DESCRIPTION) {
    throw new Error(`Description of "${source.slug}" is ${source.description.length} characters; keep it to ${MAX_DESCRIPTION}.`);
  }
  const ids = source.sections.map((s) => s.id);
  const dupe = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dupe) {
    throw new Error(`Content page "${source.slug}" has two sections with id "${dupe}".`);
  }
  return { ...source, path: entry.path, title: entry.title, heading: source.heading ?? entry.title };
}

/** The markdown URL path of a page: '/index.md' for the home page, else '/<slug>.md'. Returns a path string. */
export function markdownPath(page: Pick<ContentPage, 'path'>): string {
  return page.path === '/' ? '/index.md' : `${page.path.replace(/\/$/, '')}.md`;
}

/** The route-handler segment that serves a page's markdown ('index' for home, else the slug). Returns a string. */
export function markdownName(page: Pick<ContentPage, 'path'>): string {
  return markdownPath(page).slice(1, -'.md'.length);
}
