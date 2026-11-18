import Link from 'next/link';
import { Inline } from '@/components/content/Inline';
import { DemoButtons } from '@/components/guide/DemoButtons';
import { CodeBlock } from '@/components/site/CodeBlock';
import { ButtonLink } from '@/components/site/Hero';
import { InstallButton } from '@/components/site/InstallButton';
import { Arrow, BookIcon } from '@/components/site/icons';
import { PageHead } from '@/components/site/PageHead';
import { CONTAINER, GUIDE_PROSE, PROSE_LINK } from '@/components/site/prose';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { SkipLink } from '@/components/site/SkipLink';
import { Toc, type TocItem } from '@/components/site/Toc';
import { cn } from '@/lib/cn';
import { pageJsonLd } from '@/lib/content/jsonld';
import { FAQ_HEADING, RELATED_HEADING, relatedLabel } from '@/lib/content/markdown';
import type { Block, ContentPage } from '@/lib/content/types';
import { jsonLdHtml } from '@/lib/jsonld';
import { PAGES } from '@/lib/pages';

const FAQ_ID = 'faq';
const RELATED_ID = 'related-guides';

/**
 * One content block in guide markup. Bare p/ul/h3/table elements take their look from GUIDE_PROSE; code and tables
 * get their frames here. Returns the element.
 */
function GuideBlock({ block }: { block: Block }) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case 'heading':
      return (
        <h3 id={block.id}>
          <Inline text={block.text} />
        </h3>
      );
    case 'list': {
      const items = block.items.map((item) => (
        <li key={item}>
          <Inline text={item} />
        </li>
      ));
      return block.ordered ? <ol className="my-5 list-decimal ps-[22px]">{items}</ol> : <ul>{items}</ul>;
    }
    case 'code':
      return (
        <CodeBlock label={block.label} run={block.run} className="my-6">
          <pre>
            <code>{block.code}</code>
          </pre>
        </CodeBlock>
      );
    case 'table':
      return (
        <div role="region" aria-label={block.label} tabIndex={0} className="my-6 overflow-x-auto rounded-card bg-white px-[25px] py-2 shadow-card">
          <table>
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h}>
                    <Inline text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((c, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: cells are static and positional
                    <td key={i}>
                      <Inline text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'demo':
      return <DemoButtons demos={block.demos} />;
    case 'note':
      return (
        <aside className="my-6 max-w-[600px] rounded-card bg-white px-[25px] py-4 text-[15.5px] text-text-2 shadow-card">
          <strong className="font-semibold text-ink">Note: </strong>
          <Inline text={block.text} />
        </aside>
      );
    default:
      return null;
  }
}

/** A run of blocks; keys are positional because blocks are static content. Returns a fragment. */
function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static content, never reordered
        <GuideBlock key={i} block={block} />
      ))}
    </>
  );
}

const RELATED_LINK =
  'text-[16px] font-medium text-ink no-underline transition-colors duration-(--t-out) ease-hover after:absolute after:inset-0 group-hover:text-blue';

/** "Related guides" card: one row per registry path, the title before its colon as the link and the tagline below. Returns a section. */
function RelatedGuides({ paths }: { paths: string[] }) {
  const entries = paths.flatMap((path) => PAGES.filter((p) => p.path === path));
  return (
    <section aria-labelledby={RELATED_ID} className="mt-[72px] rounded-card bg-white px-[25px] pt-6 pb-2 shadow-card">
      <h2 id={RELATED_ID} className="text-[24px]/[1.2] font-semibold tracking-[-0.02em]">
        {RELATED_HEADING}
      </h2>
      <ul className="mt-3">
        {entries.map((entry) => (
          <li key={entry.path} className="group relative flex items-center gap-4 border-t border-line py-3 first:border-t-0">
            <span className="grid min-w-0 flex-1 gap-0.5">
              <Link href={entry.path} className={RELATED_LINK}>
                {relatedLabel(entry.title)}
              </Link>
              <span className="text-[14px] text-text-2">{entry.tagline}</span>
            </span>
            <Arrow className="text-text-2 group-hover:text-blue" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** End-of-article call to action: install command plus a link to the docs, in one white card. Returns an aside. */
function GuideCta() {
  return (
    <aside className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-card bg-white px-[25px] py-6 shadow-card">
      <div className="grid gap-1">
        <p className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Add Boing to your app</p>
        <p className="text-[15px] text-text-2">One component, one function, no stylesheet to import.</p>
      </div>
      <div className="flex max-w-full flex-wrap items-center gap-3">
        <InstallButton />
        <ButtonLink href="/docs/">Read the docs</ButtonLink>
      </div>
    </aside>
  );
}

/** "On this page" entries: every section, then the FAQ and related guides when the page has them. Returns the list. */
function tocItems(page: ContentPage): TocItem[] {
  const items = page.sections.map((s) => ({ id: s.id, label: s.heading }));
  if (page.faq?.length) {
    items.push({ id: FAQ_ID, label: FAQ_HEADING });
  }
  if (page.related?.length) {
    items.push({ id: RELATED_ID, label: RELATED_HEADING });
  }
  return items;
}

/**
 * Shell for every guide page (DESIGN.md §4 inner pages), rendered from a content-model page: JSON-LD (TechArticle,
 * FAQPage, BreadcrumbList), skip link, light SiteNav, page head (kicker, h1, lead, docs/playground buttons), the
 * sections with a right "On this page" rail, the FAQ, related guides, a CTA card and SiteFooter. Returns the page element.
 */
export function GuidePage({ page }: { page: ContentPage }) {
  return (
    <>
      {pageJsonLd(page).map((data, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed order, never reordered
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }} />
      ))}
      <SkipLink />
      <SiteNav tone="light" />
      <main id="main">
        <article className={cn(CONTAINER, 'grid grid-cols-[minmax(0,1fr)] gap-x-[70px] pt-[140px] pb-24 max-sm:pt-28 lg:grid-cols-[minmax(0,810px)_minmax(0,1fr)]')}>
          <PageHead
            className="lg:col-start-1"
            icon={<BookIcon />}
            kicker="Guide"
            title={page.heading}
            intro={<Inline text={page.lead} linkClassName={PROSE_LINK} />}
            actions={
              <>
                <ButtonLink href="/docs/" variant="dark">
                  Read the docs
                </ButtonLink>
                <ButtonLink href="/playground/">Playground</ButtonLink>
              </>
            }
          />
          <div className="mt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-[200px]">
            <Toc groups={[{ items: tocItems(page) }]} />
          </div>
          <div className="min-w-0 lg:col-start-1">
            <div className={cn(GUIDE_PROSE, 'mt-4')}>
              <Blocks blocks={page.intro ?? []} />
              {page.sections.map((section) => (
                <section key={section.id} aria-labelledby={section.id}>
                  <h2 id={section.id}>
                    <Inline text={section.heading} />
                  </h2>
                  <Blocks blocks={section.blocks} />
                </section>
              ))}
              {page.faq?.length ? (
                <section aria-labelledby={FAQ_ID}>
                  <h2 id={FAQ_ID}>{FAQ_HEADING}</h2>
                  {page.faq.map(({ q, a }) => (
                    <div key={q}>
                      <h3>{q}</h3>
                      <p>
                        <Inline text={a} />
                      </p>
                    </div>
                  ))}
                </section>
              ) : null}
            </div>
            {page.related?.length ? <RelatedGuides paths={page.related} /> : null}
            <GuideCta />
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
