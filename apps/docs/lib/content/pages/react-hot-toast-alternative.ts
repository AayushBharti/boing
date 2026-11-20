import { definePage } from '../define';

/** Guide: Boing compared with react-hot-toast, with matching calls, spring motion and a migration table. */
export default definePage({
  slug: 'react-hot-toast-alternative',
  heading: 'A react-hot-toast alternative with spring motion',
  description:
    'A react-hot-toast alternative with the same kind of calls: toast.success, toast.promise and one Toaster, plus spring motion and toasts that morph in place.',
  lead:
    'If you like react-hot-toast’s small API but want toasts that move on springs and change in place, Boing keeps the familiar calls (`toast.success`, `toast.error`, `toast.promise`, `<Toaster />`) and swaps fixed-time slides for physics.',
  published: '2026-11-20',
  intro: [{ type: 'demo', demos: ['success', 'promise'] }],
  sections: [
    {
      id: 'what-stays-the-same',
      heading: 'What stays the same',
      blocks: [
        {
          type: 'paragraph',
          text: 'Both libraries use one `<Toaster />` and a `toast` object you import anywhere, with no provider. The everyday calls read almost the same:',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `import { toast } from 'react-boing';

toast.success('Settings saved');
toast.error('Could not save settings');

await toast.promise(saveSettings(values), {
  loading: 'Saving…',
  success: 'Settings saved',
  error: (err) => \`Save failed: \${String(err)}\`,
});`,
        },
      ],
    },
    {
      id: 'what-changes',
      heading: 'What changes',
      blocks: [
        {
          type: 'list',
          items: [
            '**Motion.** Toasts enter, resize and leave on springs, so a toast interrupted mid-move keeps going smoothly. The [animation guide](/react-toast-animation/) explains how.',
            '**One toast at a time.** A new message morphs the visible toast instead of adding another one. Repeats of the same message show a `×2` counter.',
            '**Undo built in.** An `action` whose `onClick` returns a patch turns the toast into a confirmation, as in the [undo guide](/undo-toast/).',
            '**Timing by type.** Success, warning and info close after 5 seconds; errors, loading toasts and toasts with buttons stay until handled.',
            '**Text only.** There is no custom JSX toast. You get a title, description, meta text, image, progress bar and buttons.',
          ],
        },
      ],
    },
    {
      id: 'migration-table',
      heading: 'How do react-hot-toast calls translate?',
      blocks: [
        {
          type: 'table',
          label: 'react-hot-toast to Boing migration',
          head: ['react-hot-toast', 'Boing'],
          rows: [
            ['`import toast, { Toaster } from \'react-hot-toast\'`', '`import { toast, Toaster } from \'react-boing\'`'],
            ['`toast(\'Hello\')`', '`toast.info(\'Hello\')`'],
            ['`toast.success` / `toast.error` / `toast.loading`', 'Same names, plus `toast.warning` and `toast.info`'],
            ['`toast.promise(p, { loading, success, error })`', 'Same shape'],
            ['`toast.success(\'Done\', { id })` to replace a toast', '`toast.update(id, { type: \'success\', title: \'Done\' })`'],
            ['`toast.dismiss(id?)`', '`toast.dismiss(id?)`'],
            ['`toast.remove(id?)`', '`toast.dismiss(id, { immediate: true })`'],
            ['`toast.custom(…)` and JSX messages', 'No equivalent'],
            ['Headless hook for your own UI', '`toast.subscribe` and `toast.getState` with `useSyncExternalStore`'],
          ],
        },
        {
          type: 'paragraph',
          text: '`duration` (in milliseconds) and `id` carry over as options. Boing adds `description`, `meta`, `image`, `progress` and two button slots; the full list is in [toast options](/docs/#options).',
        },
      ],
    },
    {
      id: 'when-to-stay',
      heading: 'When react-hot-toast is the better fit',
      blocks: [
        {
          type: 'paragraph',
          text: 'Stay with react-hot-toast if you render custom components inside toasts, build your own toast UI on its headless hook, or simply want several toasts visible at once. Those are things it does well and Boing does not try to do.',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'Can I swap react-hot-toast for Boing without changing my calls?',
      a: 'Close but not exact. `toast.success`, `toast.error`, `toast.loading`, `toast.promise` and `toast.dismiss` carry over; bare `toast()` calls and custom JSX toasts need changing.',
    },
    {
      q: 'Can I keep my toast.promise calls?',
      a: 'Yes. The messages object has the same `loading`, `success` and `error` keys, and success and error can be functions of the result or error.',
    },
    {
      q: 'Does Boing need an animation library?',
      a: 'No. It has no runtime dependencies. The springs are solved in the library and played with the Web Animations API and CSS.',
    },
    {
      q: 'Can I turn the spring bounce down?',
      a: 'Yes. Pass `springs` to `toast.configure` with a higher `damping` for `enter`, `morph` or `stack`.',
    },
  ],
  related: ['/sonner-alternative/', '/react-toast-animation/', '/react-toast/', '/docs/'],
});
