import { llmsFullTxt } from '@/lib/content/llms';

export const dynamic = 'force-static';

/** /llms-full.txt: the markdown of every content page in one file. Returns a text Response. */
export function GET(): Response {
  return new Response(llmsFullTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
