import { notFound } from 'next/navigation';
import { renderCard } from '@/lib/og';
import { PAGES, pageBySlug } from '@/lib/pages';

export const dynamic = 'force-static';
export const dynamicParams = false;

/** One social card per page, built at build time. */
export function generateStaticParams(): { slug: string }[] {
  return PAGES.map((p) => ({ slug: p.slug }));
}

/** Returns the PNG social card for `slug`. Unknown slugs 404 via `dynamicParams = false`; `notFound()` is a guard. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const page = pageBySlug((await params).slug);
  if (!page) {
    notFound();
  }
  return renderCard(page);
}
