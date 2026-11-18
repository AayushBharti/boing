import { llmsTxt } from '@/lib/content/llms';

export const dynamic = 'force-static';

/** /llms.txt: an overview of Boing for language models, with links to every page's markdown. Returns a text Response. */
export function GET(): Response {
  return new Response(llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
