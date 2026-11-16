import { notFound } from 'next/navigation';
import { CONTENT, contentByMarkdownName, markdownName, toMarkdown } from '@/lib/content';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';
export const dynamicParams = false;

/** One markdown file per content page ('index' for home), built at build time. Returns the params list. */
export function generateStaticParams(): { name: string }[] {
  return CONTENT.map((page) => ({ name: markdownName(page) }));
}

/**
 * Serves a content page as markdown. Reached through rewrites: `/<name>.md`, or the page's own URL with
 * `Accept: text/markdown`. The canonical Link header points search engines at the HTML page. Unknown names 404.
 * Returns a text/markdown Response.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const page = contentByMarkdownName((await params).name);
  if (!page) {
    notFound();
  }
  return new Response(toMarkdown(page), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      Link: `<${SITE_URL}${page.path}>; rel="canonical"`,
    },
  });
}
