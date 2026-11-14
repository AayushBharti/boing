/*
 * The content model: one typed object per page, rendered twice (React for the HTML page, `toMarkdown` for `/<page>.md`).
 * See lib/content/index.ts for how to add a page.
 *
 * Every string marked "inline" accepts a tiny markdown subset (lib/content/inline.ts): `code`, **bold**,
 * [label](/path/) links (site paths, `#id` anchors on the same page or https URLs) and <kbd>Key</kbd>.
 */

/** Names of the "Try it" buttons a guide can show (see components/guide/DemoButtons.tsx). */
export type DemoName = 'success' | 'error' | 'promise' | 'undo' | 'progress';

/** Names of the docs code samples that have a Run button (see components/docs/examples.ts). */
export type ExampleName = 'show' | 'promise' | 'progress' | 'undo' | 'sound';

/** A paragraph of inline text. */
export interface ParagraphBlock {
  type: 'paragraph';
  text: string;
}

/** A bullet (or numbered) list; each item is inline text. */
export interface ListBlock {
  type: 'list';
  items: string[];
  ordered?: boolean;
}

/** A code sample. `label` is the code frame's top bar ("Terminal", "app/layout.tsx"); `lang` is the fence language. */
export interface CodeBlockData {
  type: 'code';
  label: string;
  lang: 'bash' | 'tsx' | 'ts' | 'css' | 'html';
  code: string;
  /** Adds a Run button that plays this sample as real toasts. */
  run?: ExampleName;
}

/** A table. `label` names the scroll region for screen readers; `head` and every cell are inline text. */
export interface TableBlock {
  type: 'table';
  label: string;
  head: string[];
  rows: string[][];
}

/** A row of "Try it" buttons. HTML only: left out of the markdown. */
export interface DemoBlock {
  type: 'demo';
  demos: DemoName[];
}

/** A short aside, rendered as a callout (HTML) or a blockquote (markdown). Inline text. */
export interface NoteBlock {
  type: 'note';
  text: string;
}

/** A sub-heading (h3) inside a section. With `id` it becomes a link target. */
export interface HeadingBlock {
  type: 'heading';
  text: string;
  id?: string;
}

/** Any block a section can hold. */
export type Block = ParagraphBlock | ListBlock | CodeBlockData | TableBlock | DemoBlock | NoteBlock | HeadingBlock;

/** One h2 section. `id` is its anchor (keep it stable: other pages link to it); `group` labels the docs rail. */
export interface Section {
  id: string;
  heading: string;
  blocks: Block[];
  group?: string;
}

/** One question and its answer (inline text). Feeds the FAQ section and the FAQPage JSON-LD. */
export interface Faq {
  q: string;
  a: string;
}

/** What a page author writes. `path` and `title` come from the registry (lib/pages.ts), so they never drift. */
export interface PageSource {
  /** Registry slug, e.g. 'undo-toast'. Must exist in lib/pages.ts. */
  slug: string;
  /** Visible h1. Defaults to the registry title. */
  heading?: string;
  /** Meta description: unique, at most 155 characters. */
  description: string;
  /** Answer-first opening: one or two sentences that answer the page's question. Inline text. */
  lead: string;
  /** Blocks between the lead and the first section, e.g. a "Try it" demo row. */
  intro?: Block[];
  sections: Section[];
  /** Three to five questions. */
  faq?: Faq[];
  /** Registry paths of related pages, e.g. '/loading-toast/'. Shown as "Related guides". */
  related?: string[];
  /** ISO dates for the article JSON-LD. */
  published?: string;
  modified?: string;
}

/** A resolved page: the source plus its registry path and title. */
export interface ContentPage extends Omit<PageSource, 'heading'> {
  path: string;
  title: string;
  heading: string;
}
