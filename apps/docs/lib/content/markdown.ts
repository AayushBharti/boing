import { PAGES } from '../pages';
import { SITE_URL } from '../site';
import { inlineToMarkdown } from './inline';
import type { Block, ContentPage } from './types';

/** Heading of the FAQ section, in HTML and markdown alike. */
export const FAQ_HEADING = 'Frequently asked questions';
/** Heading of the related-pages section. */
export const RELATED_HEADING = 'Related guides';

/** A fence long enough that no run of backticks inside `code` can close it. Returns the fence string. */
function fenceFor(code: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  return '`'.repeat(longest + 1);
}

/** One table cell: inline markdown with pipes and line breaks escaped so the row stays intact. Returns a string. */
function cell(text: string, path: string): string {
  return inlineToMarkdown(text, path).replaceAll('|', '\\|').replaceAll('\n', ' ');
}

/** Markdown for one block, or null when the block is HTML only (demo buttons). Returns a string or null. */
function blockToMarkdown(block: Block, path: string): string | null {
  switch (block.type) {
    case 'paragraph':
      return inlineToMarkdown(block.text, path);
    case 'heading':
      return `### ${inlineToMarkdown(block.text, path)}`;
    case 'list':
      return block.items.map((item, i) => `${block.ordered ? `${i + 1}.` : '-'} ${inlineToMarkdown(item, path)}`).join('\n');
    case 'code': {
      const fence = fenceFor(block.code);
      return `${fence}${block.lang}\n${block.code}\n${fence}`;
    }
    case 'table': {
      const head = `| ${block.head.map((h) => cell(h, path)).join(' | ')} |`;
      const rule = `| ${block.head.map(() => '---').join(' | ')} |`;
      const rows = block.rows.map((r) => `| ${r.map((c) => cell(c, path)).join(' | ')} |`);
      return [head, rule, ...rows].join('\n');
    }
    case 'note':
      return `> **Note:** ${inlineToMarkdown(block.text, path)}`;
    case 'demo':
      return null;
    default:
      return null;
  }
}

/** "Label: tagline" link line for a related registry path; the label is the registry title up to its first colon. */
function relatedLine(path: string): string | null {
  const entry = PAGES.find((p) => p.path === path);
  if (!entry) {
    return null;
  }
  return `- [${relatedLabel(entry.title)}](${SITE_URL}${entry.path}): ${entry.tagline}`;
}

/** Short link label from a registry title: the part before the first colon. Returns a string. */
export function relatedLabel(title: string): string {
  return title.split(':')[0] ?? title;
}

/**
 * The page as GitHub-flavoured markdown: registry title as `#`, the lead, each section as `##`, the FAQ as `##` with
 * `###` questions and related pages as a link list. Every link is absolute (https://boing.aayushbharti.in/…).
 * Returns the markdown string, ending in one newline.
 */
export function toMarkdown(page: ContentPage): string {
  const parts: string[] = [`# ${page.title}`, inlineToMarkdown(page.lead, page.path)];
  for (const block of page.intro ?? []) {
    const out = blockToMarkdown(block, page.path);
    if (out !== null) {
      parts.push(out);
    }
  }
  for (const section of page.sections) {
    parts.push(`## ${inlineToMarkdown(section.heading, page.path)}`);
    for (const block of section.blocks) {
      const out = blockToMarkdown(block, page.path);
      if (out !== null) {
        parts.push(out);
      }
    }
  }
  if (page.faq?.length) {
    parts.push(`## ${FAQ_HEADING}`);
    for (const { q, a } of page.faq) {
      parts.push(`### ${q}`, inlineToMarkdown(a, page.path));
    }
  }
  const related = (page.related ?? []).map(relatedLine).filter((l): l is string => l !== null);
  if (related.length) {
    parts.push(`## ${RELATED_HEADING}`, related.join('\n'));
  }
  parts.push(`Source: ${SITE_URL}${page.path}`);
  return `${parts.join('\n\n')}\n`;
}
