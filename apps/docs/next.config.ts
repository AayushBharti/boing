import path from 'node:path';
import type { NextConfig } from 'next';
import { CONTENT, markdownName } from './lib/content';

/** Matches requests whose Accept header asks for markdown (content negotiation for agents). */
const WANTS_MARKDOWN = [{ type: 'header' as const, key: 'accept', value: '(.*)text/markdown(.*)' }];

const config: NextConfig = {
  // The library is read from its TypeScript source (tsconfig paths), which lives outside this app.
  turbopack: { root: path.join(import.meta.dirname, '../..') },
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  trailingSlash: true,
  async redirects() {
    return [{ source: '/docs.html', destination: '/docs/', permanent: true }];
  },
  async rewrites() {
    return {
      // Before the filesystem, so a markdown Accept header wins over the static HTML page.
      beforeFiles: CONTENT.map((page) => ({
        source: page.path,
        has: WANTS_MARKDOWN,
        destination: `/md/${markdownName(page)}/`,
      })),
      afterFiles: [{ source: '/:name.md', destination: '/md/:name/' }],
      fallback: [],
    };
  },
  async headers() {
    // Content pages answer with HTML or markdown depending on Accept, so caches must key on it.
    return CONTENT.map((page) => ({ source: page.path, headers: [{ key: 'Vary', value: 'Accept' }] }));
  },
};

export default config;
