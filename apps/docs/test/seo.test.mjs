// Built-output checks for SEO and branding. Run after `next build`: `pnpm build && pnpm test`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '.next/server/app');
const ORIGIN = 'https://boing.aayushbharti.in';

/** Every public path; the sitemap must list exactly these. */
const PATHS = [
  '/', '/docs/', '/playground/',
  '/react-toast/', '/nextjs-toast/', '/shadcn-toast/', '/sonner-alternative/', '/react-hot-toast-alternative/',
  '/loading-toast/', '/undo-toast/', '/toast-notification-ux/', '/toast-vs-snackbar/', '/toast-accessibility/',
  '/react-toast-animation/',
];

/** Slug for a path: 'home' for '/', else the path without slashes. */
const slugOf = (path) => (path === '/' ? 'home' : path.replaceAll('/', ''));

/** Built HTML for a public path. Throws if the build output is missing. */
function html(path) {
  const file = join(OUT, path === '/' ? 'index.html' : `${slugOf(path)}.html`);
  if (!existsSync(file)) {
    throw new Error(`Missing ${file}. Run \`pnpm build\` first.`);
  }
  return readFileSync(file, 'utf8');
}

test('canonical-real-domain', () => {
  for (const path of PATHS) {
    assert.match(html(path), new RegExp(`<link rel="canonical" href="${ORIGIN}${path}"`), path);
  }
});

test('no-example-com', () => {
  let hits = '';
  try {
    hits = execFileSync('rg', ['-l', 'example\\.com', '--glob', '!node_modules', '--glob', '!.next', '--glob', '!test', ROOT], { encoding: 'utf8' });
  } catch (e) {
    if (e.status !== 1) {
      throw e;
    }
  }
  assert.equal(hits.trim(), '', `example.com still in: ${hits}`);
  for (const path of PATHS) {
    assert.doesNotMatch(html(path), /example\.com/, path);
  }
});

test('sitemap-matches-registry', () => {
  const xml = readFileSync(join(OUT, 'sitemap.xml.body'), 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs.sort(), PATHS.map((p) => `${ORIGIN}${p}`).sort());
});

test('logo-in-every-header', () => {
  for (const path of PATHS) {
    const page = html(path);
    assert.match(page, /data-logo/, path);
    assert.match(page, /aria-label="Boing home"/, path);
  }
});

test('favicon-is-icon-svg', () => {
  const page = html('/');
  assert.match(page, /<link rel="icon" href="\/icon\.svg/);
  assert.doesNotMatch(page, /favicon\.svg/);
});

test('no-demos-nav-label', () => {
  for (const path of ['/docs/', '/playground/']) {
    assert.doesNotMatch(html(path), />Demos</, path);
  }
});

test('home-h1', () => {
  assert.match(html('/'), />Toasts that feel alive<\/h1>/);
});

test('home-title', () => {
  assert.match(html('/'), /<title>Boing: animated spring toasts for React<\/title>/);
});

test('home-sub', () => {
  assert.match(html('/'), /Boing is a React toast that springs, squashes and morphs in place instead of stacking\. Zero dependencies\. One component and one function call\./);
});

test('og-meta-every-page', () => {
  for (const path of PATHS) {
    const page = html(path);
    const img = `${ORIGIN}/og/${slugOf(path)}/`;
    assert.match(page, new RegExp(`<meta property="og:image" content="${img}"`), path);
    assert.match(page, new RegExp(`<meta name="twitter:image" content="${img}"`), path);
  }
});

test('og-static-files', () => {
  for (const path of PATHS) {
    assert.ok(existsSync(join(OUT, 'og', `${slugOf(path)}.body`)), `no built card for ${path}`);
  }
});

test('og-unknown-404', () => {
  assert.ok(!existsSync(join(OUT, 'og', 'nope.body')));
});

test('animation-guide', () => {
  const page = html('/react-toast-animation/');
  assert.match(page, /<h1>[^<]+<\/h1>/);
  assert.match(page, /<link rel="canonical" href="https:\/\/boing\.aayushbharti\.in\/react-toast-animation\/"/);
  assert.match(page, /"@type":"TechArticle"/);
  assert.match(page, /"@type":"FAQPage"/);
});

const REPO_ROOT = join(ROOT, '../..');

test('home-jsonld', () => {
  const raw = html('/').match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
  assert.ok(raw, 'no JSON-LD on home');
  const ld = JSON.parse(raw);
  assert.equal(ld.codeRepository, 'https://github.com/AayushBharti/boing');
  assert.equal(ld.author?.url, 'https://aayushbharti.in');
  assert.match(String(ld.keywords), /react toast animation/);
});

test('npm-meta', () => {
  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/react-boing/package.json'), 'utf8'));
  assert.equal(pkg.description, 'Toasts that feel alive: spring-physics toast notifications for React.');
  for (const k of ['animation', 'spring', 'toast-animation', 'animated-toast', 'motion']) {
    assert.ok(pkg.keywords.includes(k), `missing keyword ${k}`);
  }
});

test('readme-identical', () => {
  const root = readFileSync(join(REPO_ROOT, 'README.md'), 'utf8');
  const pkg = readFileSync(join(REPO_ROOT, 'packages/react-boing/README.md'), 'utf8');
  assert.equal(root, pkg);
  assert.match(root, /^### Styling$/m);
  assert.match(root, /^### Configuring$/m);
  assert.match(root, /raw\.githubusercontent\.com\/AayushBharti\/boing\/main\/assets\/demo\.gif/);
});

/** Registry entries `{ path, title }` parsed from lib/pages.ts, so the test reads the same source the app does. */
function registry() {
  const src = readFileSync(join(ROOT, 'lib/pages.ts'), 'utf8');
  return [...src.matchAll(/path: '([^']+)', title: '([^']+)'/g)].map(([, path, title]) => ({ path, title }));
}

test('titles-match-registry', () => {
  const pages = registry();
  assert.deepEqual(pages.map((p) => p.path).sort(), [...PATHS].sort(), 'registry and PATHS differ');
  for (const { path, title } of pages) {
    const escaped = title.replaceAll('&', '&amp;');
    assert.match(html(path), new RegExp(`<title>${escaped.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</title>`), path);
  }
});
