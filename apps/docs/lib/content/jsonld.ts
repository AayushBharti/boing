import { AUTHOR, REPO_URL, SITE_NAME, SITE_URL } from '../site';
import { toPlainText } from './inline';
import type { ContentPage } from './types';

/** TechArticle for a content page: headline, description, URL, dates and author. Returns a JSON-LD object. */
export function articleLd(page: ContentPage): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: page.heading,
    description: page.description,
    url: `${SITE_URL}${page.path}`,
    ...(page.published && { datePublished: page.published }),
    ...(page.modified && { dateModified: page.modified }),
    author: { '@type': 'Person', ...AUTHOR },
    about: { '@type': 'SoftwareSourceCode', name: SITE_NAME, codeRepository: REPO_URL },
  };
}

/** FAQPage built from the same questions the page shows, answers as plain text. Returns a JSON-LD object or null without a FAQ. */
export function faqLd(page: ContentPage): object | null {
  if (!page.faq?.length) {
    return null;
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faq.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: toPlainText(a) },
    })),
  };
}

/** BreadcrumbList: Home, then the page. Returns a JSON-LD object. */
export function breadcrumbLd(page: ContentPage): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: page.heading, item: `${SITE_URL}${page.path}` },
    ],
  };
}

/** Every JSON-LD block for a content page: article, FAQ (when present) and breadcrumbs. Returns the list. */
export function pageJsonLd(page: ContentPage): object[] {
  return [articleLd(page), faqLd(page), breadcrumbLd(page)].filter((x): x is object => x !== null);
}
