import { definePage } from '../define';

/** Guide: one toast from loading to success or error, with toast.promise, manual updates and a progress bar. */
export default definePage({
  slug: 'loading-toast',
  heading: 'Loading toasts that turn into success or error',
  description:
    'Show a loading toast that becomes success or error in place: toast.promise for the simple case, or toast.loading and toast.update with a progress bar.',
  lead:
    'A loading toast should become the result, not sit next to it. Wrap the work in `toast.promise`, or start with `toast.loading` and call `toast.update` with the same id, and one toast goes from loading to success or error.',
  published: '2026-11-20',
  intro: [{ type: 'demo', demos: ['promise', 'progress'] }],
  sections: [
    {
      id: 'toast-promise',
      heading: 'The short way: toast.promise',
      blocks: [
        {
          type: 'paragraph',
          text: '`toast.promise` shows a loading toast, waits, then changes it into a success or an error. It takes a promise or a function that returns one.',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `import { toast } from 'react-boing';

try {
  const invoice = await toast.promise(() => createInvoice(order), {
    loading: 'Creating invoice…',
    success: (inv) => \`Invoice \${inv.number} created\`,
    error: 'Could not create the invoice',
  });
  openInvoice(invoice);
} catch {
  // The toast already shows the error; nothing else to report here.
}`,
        },
        {
          type: 'paragraph',
          text: 'It returns your promise, so you get the value back and rejections still reach your code. Handle them as you would without the toast.',
        },
      ],
    },
    {
      id: 'manual-loading-and-update',
      heading: 'More control: toast.loading and toast.update',
      blocks: [
        {
          type: 'paragraph',
          text: 'When the result needs a description, a button or a different type than plain success or error, keep the id and update it yourself:',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `const id = toast.loading('Importing contacts…');

const result = await importContacts(file);
if (result.ok) {
  toast.update(id, { type: 'success', title: 'Contacts imported', description: \`\${result.count} added\` });
} else {
  toast.update(id, { type: 'error', title: 'Import failed', description: result.error });
}`,
        },
        {
          type: 'paragraph',
          text: 'Changing the type resets the timer to that type’s usual length: the success closes after 5 seconds, the error stays until dismissed. See [update a toast](/docs/#update).',
        },
      ],
    },
    {
      id: 'progress-bar',
      heading: 'How do I show progress in a toast?',
      blocks: [
        {
          type: 'paragraph',
          text: 'Pass `progress` as a number from `0` to `1`. A thin bar along the bottom edge fills as you update it, and `progress: null` removes it.',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `const id = toast.loading('Uploading video…', { progress: 0 });

await uploadInChunks(file, (sent, total) => {
  toast.update(id, { progress: sent / total });
});

toast.update(id, { type: 'success', title: 'Video uploaded', progress: null });`,
        },
        {
          type: 'paragraph',
          text: 'Progress updates are not read out by screen readers, even when they carry a new description, so you can update as often as you like without flooding them. The final type change is announced.',
        },
      ],
    },
    {
      id: 'how-long-loading-toasts-stay',
      heading: 'How long does a loading toast stay?',
      blocks: [
        {
          type: 'paragraph',
          text: 'Until you update or dismiss it. A loading toast has no timer, so it will not vanish halfway through a slow request. That also means a forgotten update leaves it spinning, so make sure every path of your code ends in `toast.update` or `toast.dismiss(id)`.',
        },
        {
          type: 'note',
          text: 'If a newer toast has taken over the one you started, your late `update` is ignored. A slow request cannot overwrite a message that arrived after it.',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'When does a loading toast go away?',
      a: 'No. Loading toasts stay until you update them to another type or dismiss them. Once updated to success, the 5 second timer starts.',
    },
    {
      q: 'What happens if the promise rejects?',
      a: 'The toast becomes an error with your error message, and `toast.promise` returns the rejected promise so your code can handle it too.',
    },
    {
      q: 'Can the success message use the result?',
      a: 'Yes. Pass a function as `success` and it receives the resolved value. `error` can be a function of the error in the same way.',
    },
    {
      q: 'Are progress updates announced to screen readers?',
      a: 'No. Progress changes stay quiet so frequent updates do not interrupt. A change of type is announced, and so is a new title or description sent without a progress value.',
    },
  ],
  related: ['/react-toast/', '/undo-toast/', '/react-toast-animation/', '/docs/'],
});
