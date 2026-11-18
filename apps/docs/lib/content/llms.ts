import { PAGES } from '../pages';
import { REPO_URL, SITE_URL } from '../site';
import { markdownPath } from './define';
import { CONTENT } from './index';
import { toMarkdown } from './markdown';

/** The fixed overview at the top of /llms.txt: what Boing is and how to use it, in llms.txt format. */
const OVERVIEW = `# Boing (react-boing)

> Boing is a zero-dependency toast notification library for React 18+. One toast springs onto the screen, opens into a pill and morphs in place when it is updated, instead of stacking new toasts. Package: \`react-boing\` (MIT, ESM and CJS, TypeScript types included).

## Install

\`\`\`bash
npm install react-boing
\`\`\`

No CSS import is needed: \`<Toaster />\` adds its stylesheet to the start of \`<head>\`.

## Setup

Render \`<Toaster />\` once near the root of the app, then call \`toast\` from client code (event handlers, effects, async functions). In the Next.js App Router the package is already marked \`"use client"\`, so a server layout can render \`<Toaster />\`; call \`toast\` only from client components.

\`\`\`tsx
import { Toaster, toast } from 'react-boing';

export function App() {
  return (
    <>
      <button type="button" onClick={() => toast.success('Saved')}>Save</button>
      <Toaster />
    </>
  );
}
\`\`\`

## API

Exports: \`Toaster\`, \`toast\`, \`springEasing\`, \`chime\`, and the types \`Position\`, \`Theme\`, \`ToastLabels\`, \`ToastType\`, \`ToastOptions\`, \`ToastPatch\`, \`ToastAction\`, \`PromiseMessages\`, \`HeldMode\`, \`SpringConfig\`, \`SpringSettings\`, \`ToastIcons\`.

- \`toast.success | error | warning | info | loading(title, options?)\` shows a toast and returns its id. \`toast.show(type, title, options?)\` is the same with the type as an argument.
- \`toast.update(id, patch)\` changes a toast in place (\`type\`, \`title\`, any option; \`null\` removes a field). Only the newest caller that owns a toast can update it.
- \`toast.promise(promiseOrFn, { loading, success, error })\` shows loading, then success or error. Messages may be functions of the result or error. Returns the original promise; the caller handles rejections.
- \`toast.dismiss(id?, { immediate? })\`, \`toast.pause(id?)\`, \`toast.resume(id?)\`, \`toast.act(id, 'action' | 'secondary')\`, \`toast.subscribe(fn)\`, \`toast.getState()\`.
- \`toast.configure({ position, theme, labels, sound, volume, springs, icons, held })\`.
- \`<Toaster position? theme? labels? nonce? />\`. Positions: \`top-left\`, \`top-center\` (default), \`top-right\`, \`bottom-left\`, \`bottom-center\`, \`bottom-right\`. Themes: \`system\` (default), \`light\`, \`dark\`.
- \`springEasing({ stiffness, damping, mass })\` returns \`{ easing, duration }\`: a CSS \`linear()\` easing and its duration in ms.
- \`chime(type, volume?)\` plays the built-in synthesised cue for a type.

## Options

\`description\`, \`duration\` (ms; \`0\` stays until dismissed), \`action\` and \`secondary\` (\`{ label, onClick }\`; returning a patch from \`onClick\` morphs the toast, returning nothing closes it), \`progress\` (0 to 1), \`meta\`, \`image\`, \`className\`, \`id\`.

Defaults: success, warning and info close after 5000 ms. Error and loading toasts, and toasts with a button, stay until dismissed. A new toast morphs the visible one (\`held: 'replace'\`); \`held: 'list'\` keeps sticky toasts on screen beside quick ones, \`held: 'queue'\` makes new toasts wait while a sticky one is open. Springs default to enter 320/26, morph 340/27, stack 400/36 (stiffness/damping). Sound is off by default (\`sound: true\` or a function; \`volume\` 0.5).

## Styling

Set CSS variables on \`.boing-viewport\`: \`--boing-bg\`, \`--boing-fg\`, \`--boing-ring\`, \`--boing-shadow\`, \`--boing-success\`, \`--boing-error\`, \`--boing-warning\`, \`--boing-info\`, \`--boing-size\`, \`--boing-radius\`, \`--boing-gap\`, \`--boing-pad\`, \`--boing-stack-offset\`, \`--boing-stack-scale\`, \`--boing-enter-scale\`, \`--boing-stretch\`. Each toast is \`.boing[data-type][data-phase]\`; \`className\` adds a class per toast. Pass \`nonce\` to \`<Toaster />\` under a strict Content Security Policy.

## Accessibility

Toasts sit in a region labelled "Notifications" with a polite status region and an assertive alert region (errors). Alt+T focuses the toast, Escape dismisses all toasts (not while focus is in a dialog, menu, listbox or form field), hover and keyboard focus pause timers, sticky toasts get a "Dismiss notification" button, \`labels\` translates both strings, and \`prefers-reduced-motion\` replaces the springs with a short fade.
`;

/** Bullet line for one content page's markdown URL with its registry tagline. Returns a string. */
function pageLine(path: string, md: string): string {
  const entry = PAGES.find((p) => p.path === path);
  const name = entry?.title ?? path;
  return `- [${name}](${SITE_URL}${md}): ${entry?.tagline ?? ''}`.trimEnd();
}

/** /llms.txt: the overview, then every content page's markdown URL, then the full-text file and source links. Returns text. */
export function llmsTxt(): string {
  const pages = CONTENT.map((page) => pageLine(page.path, markdownPath(page))).join('\n');
  return `${OVERVIEW}
## Pages (markdown)

${pages}

## Optional

- [All pages in one file](${SITE_URL}/llms-full.txt): every page above, concatenated
- [Source code](${REPO_URL}): the react-boing repository
`;
}

/** /llms-full.txt: every content page's markdown, in registry order, separated by rules. Returns text. */
export function llmsFullTxt(): string {
  return CONTENT.map(toMarkdown).join('\n---\n\n');
}
