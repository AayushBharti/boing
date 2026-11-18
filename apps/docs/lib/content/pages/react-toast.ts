import { definePage } from '../define';

/** Guide: setting up Boing toasts in React, from install to update, promise and undo. */
export default definePage({
  slug: 'react-toast',
  heading: 'Toast notifications in React',
  description:
    'Add react toast notifications with Boing: install one package, render <Toaster /> once, call toast.success, update toasts, wrap promises and offer undo.',
  lead:
    'To show a toast in React, install `react-boing`, render `<Toaster />` once near the root, and call `toast.success(\'Saved\')` from any event handler. There is no provider to wrap and no stylesheet to import.',
  published: '2026-11-18',
  intro: [{ type: 'demo', demos: ['success', 'error', 'promise', 'undo'] }],
  sections: [
    {
      id: 'install',
      heading: 'Install the package',
      blocks: [
        { type: 'code', label: 'Terminal', lang: 'bash', code: 'npm install react-boing' },
        {
          type: 'paragraph',
          text: 'React 18 or newer is the only peer dependency. The package has no runtime dependencies, and the `<Toaster />` adds its own styles to the page when it mounts.',
        },
      ],
    },
    {
      id: 'render-the-toaster',
      heading: 'Render the Toaster once',
      blocks: [
        {
          type: 'paragraph',
          text: 'Put one `<Toaster />` near the top of your component tree. It draws whatever toast is on screen and owns the live regions that screen readers listen to.',
        },
        {
          type: 'code',
          label: 'main.tsx',
          lang: 'tsx',
          code: `import { createRoot } from 'react-dom/client';
import { Toaster } from 'react-boing';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Toaster position="bottom-center" />
  </>,
);`,
        },
        {
          type: 'paragraph',
          text: 'The `position` prop takes one of six corners and edges. Leave it out and toasts appear at the top centre. The other props are `theme`, `labels` and `nonce`, all listed in [the docs](/docs/#configure).',
        },
      ],
    },
    {
      id: 'show-a-toast',
      heading: 'How do I show a toast?',
      blocks: [
        {
          type: 'paragraph',
          text: 'Import `toast` and call the shortcut for the kind of message you have. Each one takes a title and an optional options object, and returns the toast id.',
        },
        {
          type: 'code',
          label: 'SaveButton.tsx',
          lang: 'tsx',
          code: `import { toast } from 'react-boing';

/** Saves the draft and reports the outcome in a toast. */
export function SaveButton({ save }: { save: () => Promise<void> }) {
  /** Runs the save and shows a success or error toast. */
  async function handleClick() {
    try {
      await save();
      toast.success('Draft saved');
    } catch {
      toast.error('Could not save', { description: 'Check your connection and try again.' });
    }
  }

  return (
    <button type="button" onClick={handleClick}>
      Save
    </button>
  );
}`,
        },
        {
          type: 'paragraph',
          text: 'The shortcuts are `success`, `error`, `warning`, `info` and `loading`. `toast` is a plain module-level store rather than a hook, so you can also call it from effects, data hooks or code outside React.',
        },
        {
          type: 'list',
          items: [
            'Success, warning and info toasts close after 5 seconds.',
            'Three kinds wait for the user: errors, loading toasts, and any toast that has a button. They close when dismissed or updated.',
            'Pass `duration` in milliseconds to change that, or `0` to keep a toast open.',
          ],
        },
      ],
    },
    {
      id: 'update-a-toast',
      heading: 'Update a toast instead of adding another',
      blocks: [
        {
          type: 'paragraph',
          text: 'Boing keeps one toast on screen. A new call while one is visible changes the visible toast into the new message, and you can also change a specific toast by id:',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `const id = toast.loading('Publishing…');

try {
  await publish();
  toast.update(id, { type: 'success', title: 'Published' });
} catch {
  toast.update(id, { type: 'error', title: 'Publishing failed' });
}`,
        },
        {
          type: 'paragraph',
          text: 'For the common case there is `toast.promise`, which does the same three steps for you and hands the promise back:',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `await toast.promise(publish(), {
  loading: 'Publishing…',
  success: 'Published',
  error: 'Publishing failed',
});`,
        },
        {
          type: 'paragraph',
          text: 'The returned promise still rejects when yours does, so keep your own `try`/`catch` around it. More patterns are in the [loading toast guide](/loading-toast/).',
        },
      ],
    },
    {
      id: 'add-undo',
      heading: 'Add an undo button',
      blocks: [
        {
          type: 'paragraph',
          text: 'Give the toast an `action`. When its `onClick` returns a patch, the toast turns into that patch; when it returns nothing, the toast closes.',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `toast.success('Comment deleted', {
  action: {
    label: 'Undo',
    onClick: () => {
      restoreComment(commentId);
      return { type: 'info', title: 'Comment restored' };
    },
  },
});`,
        },
        {
          type: 'paragraph',
          text: 'A toast with a button stays open until someone uses or dismisses it. The [undo toast guide](/undo-toast/) covers when to use this instead of a confirm dialog.',
        },
      ],
    },
    {
      id: 'style-and-configure',
      heading: 'Style and configure',
      blocks: [
        {
          type: 'paragraph',
          text: 'Colours, radius and spacing are CSS variables on `.boing-viewport`, such as `--boing-bg` and `--boing-radius`. Behaviour that has no prop, like sound or how several open toasts share the screen, goes through `toast.configure`:',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `toast.configure({ held: 'list', sound: true, volume: 0.3 });`,
        },
        {
          type: 'paragraph',
          text: 'See [styling](/docs/#styling), [held modes](/docs/#held) and [sound](/docs/#sound) in the docs, or try looks in the [playground](/playground/).',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'Do I need a context provider to use toasts in React?',
      a: 'No. `toast` is a shared store and `<Toaster />` reads from it, so you render the Toaster once and import `toast` wherever you need it.',
    },
    {
      q: 'Is there a stylesheet to add?',
      a: 'No. The Toaster inserts its stylesheet at the start of `<head>` when it mounts. Your own CSS loads later, so it overrides the defaults without `!important`.',
    },
    {
      q: 'Can I show more than one toast at a time?',
      a: 'By default a new toast replaces the visible one by morphing it. Set `toast.configure({ held: \'list\' })` to keep errors and other sticky toasts on screen while quick ones appear beside them.',
    },
    {
      q: 'How do I close a toast from code?',
      a: 'Call `toast.dismiss(id)` with the id a shortcut returned, or `toast.dismiss()` with no id to close every toast.',
    },
  ],
  related: ['/docs/', '/nextjs-toast/', '/loading-toast/', '/undo-toast/'],
});
