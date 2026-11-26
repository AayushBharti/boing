// Markdown output, content negotiation, FAQ JSON-LD and llms.txt. Run after `next build`: `pnpm build && pnpm test`.
// The negotiation tests start `next start` on a spare port and stop it afterwards.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '.next/server/app');
const ORIGIN = 'https://boing.aayushbharti.in';
const PORT = 5297;
const BASE = `http://localhost:${PORT}`;

/** Registry entries `{ slug, path }` parsed from lib/pages.ts. */
function registry() {
  const src = readFileSync(join(ROOT, 'lib/pages.ts'), 'utf8');
  return [...src.matchAll(/slug: '([^']+)', path: '([^']+)'/g)].map(([, slug, path]) => ({ slug, path }));
}

/** Slugs that have a content file in lib/content/pages and are listed in the CONTENT registry (lib/content/index.ts). */
function contentSlugs() {
  const index = readFileSync(join(ROOT, 'lib/content/index.ts'), 'utf8');
  return readdirSync(join(ROOT, 'lib/content/pages'))
    .filter((f) => f.endsWith('.ts'))
    .map((f) => f.replace(/\.ts$/, ''))
    .filter((slug) => index.includes(`'./pages/${slug}'`));
}

/** Markdown name for a slug: 'index' for home. */
const mdName = (slug) => (slug === 'home' ? 'index' : slug);
/** Path of a registry slug. */
const pathOf = (slug) => registry().find((p) => p.slug === slug)?.path;
/** Built HTML for a slug. */
const html = (slug) => readFileSync(join(OUT, slug === 'home' ? 'index.html' : `${slug}.html`), 'utf8');

test('every content page has a built .md route with text/markdown', () => {
  const slugs = contentSlugs();
  assert.ok(slugs.length >= 3, 'expected home, docs and react-toast-animation at least');
  for (const slug of slugs) {
    const name = mdName(slug);
    const meta = JSON.parse(readFileSync(join(OUT, 'md', `${name}.meta`), 'utf8'));
    assert.equal(meta.headers['content-type'], 'text/markdown; charset=utf-8', name);
    const body = readFileSync(join(OUT, 'md', `${name}.body`), 'utf8');
    assert.match(body, /^# \S/, `${name} starts with a # title`);
    assert.doesNotMatch(body, /\]\(\/[^)]*\)/, `${name} has a relative link`);
  }
});

test('every guide in the registry has content (fails until each guide is written)', () => {
  const have = new Set(contentSlugs());
  const missing = registry()
    .filter((p) => p.slug !== 'playground')
    .map((p) => p.slug)
    .filter((slug) => !have.has(slug));
  assert.deepEqual(missing, [], `no content yet: ${missing.join(', ')}`);
});

test('no .md route for pages without content', () => {
  const have = new Set(contentSlugs().map(mdName));
  const built = readdirSync(join(OUT, 'md')).filter((f) => f.endsWith('.body')).map((f) => f.replace(/\.body$/, ''));
  assert.deepEqual(built.sort(), [...have].sort());
});

test('content pages link their markdown alternate', () => {
  for (const slug of contentSlugs()) {
    const href = `${ORIGIN}/${mdName(slug)}.md`;
    assert.match(html(slug), new RegExp(`<link rel="alternate" type="text/markdown" href="${href.replaceAll('.', '\\.')}"`), slug);
  }
});

test('FAQ JSON-LD on content pages that show a FAQ', () => {
  for (const slug of contentSlugs().filter((s) => s !== 'home')) {
    const page = html(slug);
    const blocks = [...page.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const faq = blocks.find((b) => b['@type'] === 'FAQPage');
    assert.ok(faq, `${slug}: no FAQPage`);
    assert.ok(faq.mainEntity.length >= 3 && faq.mainEntity.length <= 5, `${slug}: FAQ should have 3–5 questions`);
    for (const q of faq.mainEntity) {
      assert.match(page, new RegExp(`<h3[^>]*>${q.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</h3>`), `${slug}: question not visible`);
      assert.doesNotMatch(q.acceptedAnswer.text, /`|\*\*|\]\(/, `${slug}: markup in JSON-LD answer`);
    }
    assert.ok(blocks.some((b) => b['@type'] === 'TechArticle'), `${slug}: no TechArticle`);
  }
});

test('meta descriptions are unique and at most 155 characters', () => {
  const seen = new Set();
  for (const slug of contentSlugs()) {
    const d = html(slug).match(/<meta name="description" content="([^"]*)"/)?.[1];
    assert.ok(d, slug);
    const text = d.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&').replaceAll('&#x27;', "'");
    assert.ok(text.length <= 155, `${slug}: ${text.length} characters`);
    assert.ok(!seen.has(text), `${slug}: duplicate description`);
    seen.add(text);
  }
});

test('docs keeps its linked section ids', () => {
  const page = html('docs');
  for (const id of ['install', 'setup', 'nextjs', 'show', 'update', 'actions', 'options', 'configure', 'held', 'csp', 'styling', 'sound', 'a11y']) {
    assert.match(page, new RegExp(`<section id="${id}"`), id);
  }
});

test('llms.txt lists every .md URL and llms-full.txt holds every page', () => {
  const llms = readFileSync(join(OUT, 'llms.txt.body'), 'utf8');
  const full = readFileSync(join(OUT, 'llms-full.txt.body'), 'utf8');
  for (const slug of contentSlugs()) {
    assert.ok(llms.includes(`(${ORIGIN}/${mdName(slug)}.md)`), `llms.txt misses ${slug}`);
    const title = readFileSync(join(OUT, 'md', `${mdName(slug)}.body`), 'utf8').split('\n')[0];
    assert.ok(full.includes(`${title}\n`), `llms-full.txt misses ${slug}`);
  }
  assert.match(llms, /^# Boing/);
  assert.ok(llms.includes(`${ORIGIN}/llms-full.txt`));
});

/** The production server started for the negotiation tests. */
let server;

before(async () => {
  if (!existsSync(join(ROOT, '.next/BUILD_ID'))) {
    throw new Error('No build. Run `pnpm build` first.');
  }
  server = spawn(join(ROOT, 'node_modules/.bin/next'), ['start', '-p', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/llms.txt`);
      if (res.ok) {
        return;
      }
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`next start did not answer on ${BASE} within 20s`);
});

after(() => {
  server?.kill();
});

test('/<name>.md serves text/markdown', async () => {
  for (const slug of contentSlugs()) {
    const res = await fetch(`${BASE}/${mdName(slug)}.md`);
    assert.equal(res.status, 200, slug);
    assert.equal(res.headers.get('content-type'), 'text/markdown; charset=utf-8', slug);
    assert.match(res.headers.get('vary') ?? '', /Accept/, slug);
  }
  assert.equal((await fetch(`${BASE}/not-a-page.md`)).status, 404);
});

test('Accept: text/markdown on a page URL returns its markdown', async () => {
  for (const slug of contentSlugs()) {
    const path = pathOf(slug);
    const md = await fetch(`${BASE}${path}`, { headers: { accept: 'text/markdown' } });
    assert.equal(md.headers.get('content-type'), 'text/markdown; charset=utf-8', path);
    assert.match(await md.text(), /^# /, path);
    const page = await fetch(`${BASE}${path}`, { headers: { accept: 'text/html' } });
    assert.match(page.headers.get('content-type') ?? '', /text\/html/, path);
  }
  const playground = await fetch(`${BASE}/playground/`, { headers: { accept: 'text/markdown' } });
  assert.match(playground.headers.get('content-type') ?? '', /text\/html/, 'pages without content stay HTML');
});
