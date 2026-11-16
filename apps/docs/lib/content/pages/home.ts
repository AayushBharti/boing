import { definePage } from '../define';

/*
 * Home summary. The home HTML is hand-built (components/home); this entry only feeds /index.md, llms-full.txt and
 * the home page's markdown alternate link. Keep it a short, factual overview.
 */

/** Home: what Boing is, how to start and where to read more. */
export default definePage({
  slug: 'home',
  heading: 'Toasts that feel alive',
  description:
    'A React toast library with real spring physics. One toast springs, squashes and morphs in place. Zero dependencies.',
  lead:
    'Boing (`react-boing`) is a toast notification library for React. It shows one toast at a time that springs onto the screen, opens into a pill and morphs in place when you update it, with no runtime dependencies and no stylesheet to import.',
  sections: [
    {
      id: 'quick-start',
      heading: 'Quick start',
      blocks: [
        { type: 'code', label: 'Terminal', lang: 'bash', code: 'npm install react-boing' },
        {
          type: 'code',
          label: 'App.tsx',
          lang: 'tsx',
          code: `import { Toaster, toast } from 'react-boing';

export function App() {
  return (
    <>
      <button type="button" onClick={() => toast.success('Draft saved')}>Save</button>
      <Toaster />
    </>
  );
}`,
        },
      ],
    },
    {
      id: 'what-you-get',
      heading: 'What you get',
      blocks: [
        {
          type: 'list',
          items: [
            'Five types: `success`, `error`, `warning`, `info` and `loading`, each with its own drawn icon.',
            'One toast that changes in place: `toast.update(id, patch)` and `toast.promise(promise, messages)` morph the visible toast instead of stacking new ones.',
            'Action and undo buttons, progress bars, descriptions, images and a repeat counter.',
            'Real spring motion you can tune, plus `springEasing` to reuse the same spring in your own CSS or Web Animations.',
            'Styling through CSS variables, light, dark and system themes, six screen positions and right-to-left support.',
            'Live-region announcements, keyboard shortcuts, pause on hover and focus, and reduced-motion support built in.',
            'An optional synthesised chime per toast type.',
          ],
        },
      ],
    },
    {
      id: 'read-more',
      heading: 'Read more',
      blocks: [
        {
          type: 'list',
          items: [
            '[Docs](/docs/): installation, every option, styling, sound and accessibility.',
            '[Playground](/playground/): style a toast and copy its CSS.',
            '[React toast animation](/react-toast-animation/): how the springs and morphing work.',
          ],
        },
      ],
    },
  ],
});
