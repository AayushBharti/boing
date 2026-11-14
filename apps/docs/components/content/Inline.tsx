import Link from 'next/link';
import type { ReactNode } from 'react';
import { type InlineNode, parseInline } from '@/lib/content/inline';

interface InlineProps {
  /** Inline source: `code`, **bold**, [label](href) and <kbd>Key</kbd>. */
  text: string;
  /** Classes for links (docs use PROSE_LINK; guides style links from the prose wrapper). */
  linkClassName?: string;
  /** Classes for <kbd> keys. */
  kbdClassName?: string;
}

/** True for links that leave the site. Returns a boolean. */
function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

/** React nodes for parsed inline nodes; `key` prefixes keep siblings unique. Returns a node list. */
function render(nodes: InlineNode[], props: Omit<InlineProps, 'text'>, key: string): ReactNode[] {
  return nodes.map((node, i) => {
    const k = `${key}${i}`;
    switch (node.type) {
      case 'text':
        return node.value;
      case 'code':
        return <code key={k}>{node.value}</code>;
      case 'kbd':
        return (
          <kbd key={k} className={props.kbdClassName}>
            {node.value}
          </kbd>
        );
      case 'strong':
        return <strong key={k}>{render(node.children, props, `${k}-`)}</strong>;
      case 'link': {
        const children = render(node.children, props, `${k}-`);
        if (isExternal(node.href)) {
          return (
            <a key={k} href={node.href} target="_blank" rel="noreferrer" className={props.linkClassName}>
              {children}
            </a>
          );
        }
        if (node.href.startsWith('#')) {
          return (
            <a key={k} href={node.href} className={props.linkClassName}>
              {children}
            </a>
          );
        }
        return (
          <Link key={k} href={node.href} className={props.linkClassName}>
            {children}
          </Link>
        );
      }
      default:
        return null;
    }
  });
}

/** Renders inline content-model text as React nodes (no wrapper element). Returns a fragment. */
export function Inline({ text, ...props }: InlineProps) {
  return <>{render(parseInline(text), props, 'i')}</>;
}
