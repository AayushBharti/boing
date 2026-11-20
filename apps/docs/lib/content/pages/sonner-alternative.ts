import { definePage } from '../define';

/** Guide: Boing compared with Sonner, one morphing toast versus a stack, with an API mapping and a fair verdict. */
export default definePage({
  slug: 'sonner-alternative',
  heading: 'A Sonner alternative with one toast that morphs',
  description:
    'Looking for a Sonner alternative? Boing shows one toast that changes in place instead of a stack. API mapping, migration steps and when Sonner fits better.',
  lead:
    'Boing is a Sonner alternative for apps that want one toast on screen at a time. Instead of stacking a new card for each message, the visible toast changes shape and text to become the next one, while the calls (`toast.success`, `toast.promise`, `toast.dismiss`) look much the same.',
  published: '2026-11-20',
  intro: [{ type: 'demo', demos: ['success', 'error', 'promise'] }],
  sections: [
    {
      id: 'stack-or-morph',
      heading: 'A stack or one toast that morphs',
      blocks: [
        {
          type: 'paragraph',
          text: 'Sonner stacks toasts. Each call adds a card, older cards tuck behind the newest one, and the stack expands when you hover it. That works well when messages are unrelated and the user may want to read several of them.',
        },
        {
          type: 'paragraph',
          text: 'Boing treats the toast area as one slot. A new message replaces the current one by morphing it: the pill resizes on a spring, the icon redraws and the text rolls over. When the same message arrives twice in a row it shows a `×2` counter instead of a duplicate. Try the buttons above one after another to see it.',
        },
        {
          type: 'paragraph',
          text: 'If you need some toasts to stay while others come and go, `toast.configure({ held: \'list\' })` keeps sticky toasts such as errors on screen and lets quick ones appear beside them. See [held modes](/docs/#held).',
        },
      ],
    },
    {
      id: 'api-mapping',
      heading: 'How do Sonner calls map to Boing?',
      blocks: [
        {
          type: 'paragraph',
          text: 'Most calls carry over with the same names. The table compares concepts, not internals.',
        },
        {
          type: 'table',
          label: 'Sonner to Boing API mapping',
          head: ['Sonner', 'Boing', 'Notes'],
          rows: [
            ['`<Toaster />`', '`<Toaster />`', 'Rendered once. Boing takes `position`, `theme`, `labels` and `nonce`.'],
            ['`toast(\'Hello\')`', '`toast.info(\'Hello\')`', 'Boing has no bare call; pick a type or use `toast.show(type, title)`.'],
            ['`toast.success` / `error` / `warning` / `info` / `loading`', 'Same names', 'Title first, options second; each returns an id.'],
            ['`toast.promise(p, { loading, success, error })`', 'Same shape', 'Messages can be strings or functions of the result or error.'],
            ['`{ description }`', '`{ description }`', 'A second line under the title.'],
            ['`{ action: { label, onClick } }`', 'Same shape', 'In Boing, returning a patch from `onClick` morphs the toast.'],
            ['Calling again with `{ id }` to update', '`toast.update(id, patch)`', 'Passing an `id` that is already on screen also morphs it.'],
            ['`toast.dismiss(id?)`', '`toast.dismiss(id?)`', 'No id closes every toast.'],
            ['Custom JSX content', 'No equivalent', 'Boing renders text, an image, progress and up to two buttons.'],
          ],
        },
      ],
    },
    {
      id: 'migrate',
      heading: 'Switching an existing app',
      blocks: [
        {
          type: 'list',
          ordered: true,
          items: [
            'Install `react-boing` and render its `<Toaster />` where the Sonner one was.',
            'Change the imports from `sonner` to `react-boing`.',
            'Replace bare `toast(\'…\')` calls with `toast.info(\'…\')` or the type that fits.',
            'Replace update-by-id calls with `toast.update(id, { type, title })`.',
            'Move any custom JSX toasts to text, or keep those few on another component.',
          ],
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `import { toast } from 'react-boing';

const id = toast.loading('Uploading…');
await upload(file);
toast.update(id, { type: 'success', title: 'Uploaded' });`,
        },
      ],
    },
    {
      id: 'when-sonner-fits-better',
      heading: 'When Sonner is the better choice',
      blocks: [
        {
          type: 'list',
          items: [
            'You want a visible history of recent toasts, not just the latest one.',
            'Your toasts hold custom React content.',
            'You use shadcn/ui and are happy with its Sonner-based toast as it is.',
          ],
        },
        {
          type: 'paragraph',
          text: 'Boing is the better fit when toasts often follow each other in a sequence (saving, saved, undo, restored), when you care about how the motion feels, or when you want sound cues or keyboard access with <kbd>Alt</kbd>+<kbd>T</kbd> without extra setup.',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'Can Boing stack toasts like Sonner?',
      a: 'Not as its default. With `held: \'list\'` sticky toasts stay on screen and quick toasts appear beside them, but quick toasts still replace each other.',
    },
    {
      q: 'Is the toast.promise API the same?',
      a: 'The shape is the same: a promise plus `loading`, `success` and `error` messages, where the last two can be functions. Boing returns your promise, so rejections still reach your code.',
    },
    {
      q: 'Does Boing support custom JSX toasts?',
      a: 'No. A toast has a title, an optional description, meta text, an image, a progress bar and up to two buttons. You style it with CSS variables and classes.',
    },
    {
      q: 'Will my Sonner position values work?',
      a: 'Boing accepts the six positions `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center` and `bottom-right`.',
    },
  ],
  related: ['/react-hot-toast-alternative/', '/shadcn-toast/', '/react-toast-animation/', '/docs/'],
});
