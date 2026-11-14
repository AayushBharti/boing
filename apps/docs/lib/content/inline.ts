import { SITE_URL } from '../site';

/** One parsed piece of inline text. */
export type InlineNode =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'kbd'; value: string }
  | { type: 'strong'; children: InlineNode[] }
  | { type: 'link'; href: string; children: InlineNode[] };

/** `code`, **bold**, [label](href) and <kbd>Key</kbd>; the earliest match wins, so code spans shield their contents. */
const TOKEN = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|<kbd>([^<]+)<\/kbd>/g;

/** Parses inline text (the subset above) into nodes; anything else stays literal text. Returns the node list. */
export function parseInline(source: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let last = 0;
  for (const m of source.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) {
      nodes.push({ type: 'text', value: source.slice(last, at) });
    }
    const [, code, strong, label, href, kbd] = m;
    if (code !== undefined) {
      nodes.push({ type: 'code', value: code });
    } else if (strong !== undefined) {
      nodes.push({ type: 'strong', children: parseInline(strong) });
    } else if (label !== undefined && href !== undefined) {
      nodes.push({ type: 'link', href, children: parseInline(label) });
    } else if (kbd !== undefined) {
      nodes.push({ type: 'kbd', value: kbd });
    }
    last = at + m[0].length;
  }
  if (last < source.length) {
    nodes.push({ type: 'text', value: source.slice(last) });
  }
  return nodes;
}

/** Plain text of inline source with all markup removed (for JSON-LD and aria labels). Returns a string. */
export function toPlainText(source: string): string {
  return plain(parseInline(source));
}

/** Concatenated text of parsed nodes. Returns a string. */
function plain(nodes: InlineNode[]): string {
  return nodes
    .map((n) => (n.type === 'strong' || n.type === 'link' ? plain(n.children) : n.value))
    .join('');
}

/**
 * Absolute URL for a link in the page at `pagePath`: `#id` resolves against the page, `/path` against the site
 * origin, and full URLs pass through. Returns a string.
 */
export function absoluteHref(href: string, pagePath: string): string {
  if (href.startsWith('#')) {
    return `${SITE_URL}${pagePath}${href}`;
  }
  return href.startsWith('/') ? `${SITE_URL}${href}` : href;
}

/** Inline source rewritten as GitHub-flavoured markdown with absolute links. Returns a string. */
export function inlineToMarkdown(source: string, pagePath: string): string {
  return md(parseInline(source), pagePath);
}

/** Markdown for parsed nodes. Returns a string. */
function md(nodes: InlineNode[], pagePath: string): string {
  return nodes
    .map((n) => {
      switch (n.type) {
        case 'text':
          return n.value;
        case 'code':
          return `\`${n.value}\``;
        case 'kbd':
          return `<kbd>${n.value}</kbd>`;
        case 'strong':
          return `**${md(n.children, pagePath)}**`;
        case 'link':
          return `[${md(n.children, pagePath)}](${absoluteHref(n.href, pagePath)})`;
        default:
          return '';
      }
    })
    .join('');
}
