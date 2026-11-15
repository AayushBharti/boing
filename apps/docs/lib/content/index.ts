/*
 * Content registry: every page written with the content model (lib/content/types.ts). Each page here is rendered as
 * HTML by its route and as markdown at /<slug>.md (app/md/[name]/route.ts), is listed in /llms.txt and concatenated
 * into /llms-full.txt. Pages that are not in this list get no markdown route.
 *
 * Adding a guide (example: undo-toast)
 * ------------------------------------
 * 1. The slug must already be in lib/pages.ts. Its `title` there is the <title> and the markdown `#` heading; the test
 *    `titles-match-registry` checks it.
 * 2. Write `lib/content/pages/undo-toast.ts`:
 *
 *      import { definePage } from '../define';
 *
 *      export default definePage({
 *        slug: 'undo-toast',
 *        heading: 'Undo toasts in React',            // visible h1; defaults to the registry title
 *        description: '≤155 characters, unique.',
 *        lead: 'Answer the page's question in one or two sentences.',
 *        intro: [{ type: 'demo', demos: ['undo'] }],  // optional, shown between lead and first section
 *        sections: [
 *          { id: 'how-do-i-add-undo', heading: 'How do I add an undo button?', blocks: [
 *            { type: 'paragraph', text: 'Pass an `action` whose `onClick` returns a patch. See [the docs](/docs/#actions).' },
 *            { type: 'code', label: 'TypeScript', lang: 'ts', code: "toast.success('Deleted', { action: … })" },
 *          ] },
 *        ],
 *        faq: [{ q: 'Question?', a: 'Answer with `inline` markup.' }],   // 3–5 items; feeds FAQPage JSON-LD
 *        related: ['/loading-toast/', '/docs/'],                         // registry paths
 *        published: '2026-12-01',
 *      });
 *
 *    Inline text (paragraphs, list items, table cells, lead, FAQ answers) supports `code`, **bold**,
 *    [label](/path/), [label](#section-id), [label](https://…) and <kbd>Key</kbd>. Nothing else is parsed.
 *    Blocks: paragraph, list, code (optional `run` on the docs page), table, demo (HTML only), note, heading (h3).
 * 3. Import it below and add it to CONTENT.
 * 4. Create `app/(guides)/undo-toast/page.tsx`:
 *
 *      import { GuidePage } from '@/components/guide/GuidePage';
 *      import { contentMetadata } from '@/lib/content/metadata';
 *      import page from '@/lib/content/pages/undo-toast';
 *
 *      export const metadata = contentMetadata(page);
 *
 *      export default function Page() {
 *        return <GuidePage page={page} />;
 *      }
 *
 * That's all: the markdown route, the Accept: text/markdown rewrite, the alternate link, JSON-LD (TechArticle,
 * FAQPage, BreadcrumbList), llms.txt and llms-full.txt all follow from this list. Run `pnpm build && pnpm test`.
 *
 * This module (and everything it imports) uses relative imports only, because next.config.ts imports it to build
 * the content-negotiation rewrites.
 */
import { PAGES } from '../pages';
import { markdownName } from './define';
import docs from './pages/docs';
import home from './pages/home';
import loadingToast from './pages/loading-toast';
import nextjsToast from './pages/nextjs-toast';
import reactHotToastAlternative from './pages/react-hot-toast-alternative';
import reactToast from './pages/react-toast';
import reactToastAnimation from './pages/react-toast-animation';
import shadcnToast from './pages/shadcn-toast';
import sonnerAlternative from './pages/sonner-alternative';
import toastAccessibility from './pages/toast-accessibility';
import toastNotificationUx from './pages/toast-notification-ux';
import toastVsSnackbar from './pages/toast-vs-snackbar';
import undoToast from './pages/undo-toast';
import type { ContentPage } from './types';

/** Position of a page in the registry, so content lists follow lib/pages.ts order. Returns an index. */
function registryIndex(page: ContentPage): number {
  return PAGES.findIndex((p) => p.path === page.path);
}

/** Every page with content, in registry order. */
export const CONTENT: readonly ContentPage[] = [
  home,
  docs,
  reactToast,
  nextjsToast,
  shadcnToast,
  sonnerAlternative,
  reactHotToastAlternative,
  loadingToast,
  undoToast,
  toastNotificationUx,
  toastVsSnackbar,
  toastAccessibility,
  reactToastAnimation,
].sort(
  (a, b) => registryIndex(a) - registryIndex(b),
);

export { definePage, markdownName, markdownPath } from './define';
export { toMarkdown } from './markdown';
export type * from './types';

/** The content page served at markdown name `name` ('index', 'docs', …), or undefined. */
export function contentByMarkdownName(name: string): ContentPage | undefined {
  return CONTENT.find((p) => markdownName(p) === name);
}
