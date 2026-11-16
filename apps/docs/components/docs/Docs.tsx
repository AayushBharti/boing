import { DocsToastSettings } from './DocsToastSettings';
import type { ExampleName } from './examples';
import { Inline } from '@/components/content/Inline';
import { DemoButtons } from '@/components/guide/DemoButtons';
import { CodeBlock } from '@/components/site/CodeBlock';
import { ButtonLink } from '@/components/site/Hero';
import { BookIcon } from '@/components/site/icons';
import { PageHead } from '@/components/site/PageHead';
import { BULLETS, CARD, CELL, CONTAINER, H2, H3, KBD, PROSE, PROSE_LINK } from '@/components/site/prose';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { SkipLink } from '@/components/site/SkipLink';
import { type TocGroup, Toc } from '@/components/site/Toc';
import { cn } from '@/lib/cn';
import { pageJsonLd } from '@/lib/content/jsonld';
import { FAQ_HEADING } from '@/lib/content/markdown';
import type { Block, ContentPage } from '@/lib/content/types';
import { jsonLdHtml } from '@/lib/jsonld';
import { REPO_URL } from '@/lib/site';

/** Heading link: a "#" pointing at the section or sub-heading with this id; shows on heading hover or focus. */
function Anchor({ id, label }: { id: string; label: string }) {
  return (
    <a
      className="ms-1.5 inline-flex size-6 items-center justify-center rounded-md align-middle text-[0.6em] font-medium text-text-2 no-underline opacity-0 transition-opacity duration-(--t-out) ease-hover group-hover/h:opacity-100 hover:text-blue focus-visible:opacity-100 pointer-coarse:opacity-100"
      href={`#${id}`}
      aria-label={`Link to ${label}`}
    >
      #
    </a>
  );
}

/** Docs section with an id and a linked 32px h2 title. */
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid grid-cols-[minmax(0,1fr)] gap-4 last:min-h-[calc(100dvh-420px)] last:content-start">
      <h2 className={cn('group/h', H2, 'mb-1')}>
        {title}
        <Anchor id={id} label={title} />
      </h2>
      {children}
    </section>
  );
}

/** Linked h3 sub-heading that is itself a scroll target. */
function SubHeading({ id, title }: { id: string; title: string }) {
  return (
    <h3 id={id} className={cn('group/h', H3)}>
      {title}
      <Anchor id={id} label={title} />
    </h3>
  );
}

/** One docs code sample: `code` in the shared code frame, with a Run button when `run` names an example. Returns a CodeBlock. */
function Code({ label, code, run }: { label: string; code: string; run?: ExampleName }) {
  return (
    <CodeBlock label={label} run={run}>
      <pre>
        <code>{code}</code>
      </pre>
    </CodeBlock>
  );
}

/**
 * Table in a white card that scrolls sideways on its own (a labelled, focusable region), with inline markup in every
 * cell. Returns a div.
 */
function DataTable({ head, rows, label }: { head: string[]; rows: string[][]; label: string }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={cn(CARD, 'overflow-x-auto overscroll-x-contain')}>
      <table className="w-full min-w-[600px] border-collapse">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className={cn(CELL, 'text-[13px] font-medium text-text-2')}>
                <Inline text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>td]:border-b-0">
          {rows.map((row) => (
            <tr key={row.join('|')}>
              {row.map((c, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: cells are static and positional
                <td key={i} className={cn(CELL, i === 0 ? 'whitespace-nowrap' : i === row.length - 1 && 'text-text-2')}>
                  <Inline text={c} linkClassName={PROSE_LINK} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Inline text with the docs link and key styles. Returns a fragment. */
function Text({ text }: { text: string }) {
  return <Inline text={text} linkClassName={PROSE_LINK} kbdClassName={KBD} />;
}

/** One content block in docs markup, built from the helpers above. Returns the element. */
function DocBlock({ block }: { block: Block }) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p>
          <Text text={block.text} />
        </p>
      );
    case 'heading':
      return block.id ? (
        <SubHeading id={block.id} title={block.text} />
      ) : (
        <h3 className={H3}>
          <Text text={block.text} />
        </h3>
      );
    case 'list': {
      const items = block.items.map((item) => (
        <li key={item}>
          <Text text={item} />
        </li>
      ));
      return block.ordered ? <ol className="m-0 grid list-decimal gap-2.5 ps-[22px]">{items}</ol> : <ul className={BULLETS}>{items}</ul>;
    }
    case 'code':
      return <Code label={block.label} code={block.code} run={block.run} />;
    case 'table':
      return <DataTable head={block.head} rows={block.rows} label={block.label} />;
    case 'note':
      return (
        <aside className={cn(CARD, 'max-w-[600px] px-6 py-4 text-[15.5px] text-text-2')}>
          <strong className="text-ink">Note: </strong>
          <Text text={block.text} />
        </aside>
      );
    case 'demo':
      return <DemoButtons demos={block.demos} />;
    default:
      return null;
  }
}

const FAQ_ID = 'faq';

/** Rail groups: consecutive sections sharing a `group` label form one group; the FAQ closes the list. Returns the groups. */
function tocGroups(page: ContentPage): TocGroup[] {
  const groups: TocGroup[] = [];
  for (const { id, heading, group } of page.sections) {
    const last = groups.at(-1);
    if (last && last.label === group) {
      last.items.push({ id, label: heading });
    } else {
      groups.push({ label: group, items: [{ id, label: heading }] });
    }
  }
  if (page.faq?.length) {
    groups.push({ label: 'Questions', items: [{ id: FAQ_ID, label: FAQ_HEADING }] });
  }
  return groups;
}

/**
 * The docs page, rendered from its content-model page (lib/content/pages/docs.ts): JSON-LD, light nav, page head,
 * the sections (ids `install` … `a11y`, linked from other pages) with the "On this page" rail, the FAQ and the footer.
 * Run buttons on code samples play the matching example (./examples.ts). Returns the page element.
 */
export function Docs({ page }: { page: ContentPage }) {
  return (
    <>
      {pageJsonLd(page).map((data, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed order, never reordered
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }} />
      ))}
      <DocsToastSettings />
      <SkipLink />
      <SiteNav tone="light" />
      <main id="main">
        <div className={cn(CONTAINER, 'grid grid-cols-[minmax(0,1fr)] gap-x-[70px] pt-[140px] pb-24 max-sm:pt-28 lg:grid-cols-[minmax(0,810px)_minmax(0,1fr)]')}>
          <PageHead
            className="lg:col-start-1"
            icon={<BookIcon />}
            kicker="Docs"
            title={page.heading}
            intro={<Text text={page.lead} />}
            actions={
              <>
                <ButtonLink href="/playground/" variant="dark">
                  Open the playground
                </ButtonLink>
                <ButtonLink href={REPO_URL}>GitHub</ButtonLink>
              </>
            }
          />
          <div className="mt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-[200px]">
            <Toc groups={tocGroups(page)} />
          </div>
          <div className={cn(PROSE, 'mt-16 grid min-w-0 gap-[72px] lg:col-start-1')}>
            {page.sections.map((section) => (
              <Section key={section.id} id={section.id} title={section.heading}>
                {section.blocks.map((block, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: static content, never reordered
                  <DocBlock key={i} block={block} />
                ))}
              </Section>
            ))}
            {page.faq?.length ? (
              <Section id={FAQ_ID} title={FAQ_HEADING}>
                {page.faq.map(({ q, a }) => (
                  <div key={q} className="grid gap-2">
                    <h3 className={H3}>{q}</h3>
                    <p>
                      <Text text={a} />
                    </p>
                  </div>
                ))}
              </Section>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
