import { definePage } from '../define';

/** Guide: act first and offer undo in a toast, how the undo morphs the toast, timing and when to confirm instead. */
export default definePage({
  slug: 'undo-toast',
  heading: 'Undo toasts: act first, offer a way back',
  description:
    'Build an undo toast in React: do the action at once, show a toast with an Undo button that morphs into a confirmation, and keep it open long enough to use.',
  lead:
    'An undo toast does the action straight away and offers a way back, instead of asking “Are you sure?” first. In Boing, add an `action` labelled Undo whose `onClick` reverses the change and returns a patch, and the same toast turns into the confirmation.',
  published: '2026-11-21',
  intro: [{ type: 'demo', demos: ['undo'] }],
  sections: [
    {
      id: 'why-undo',
      heading: 'Why undo beats a confirm dialog',
      blocks: [
        {
          type: 'paragraph',
          text: 'A confirm dialog interrupts every time, and people learn to click through it without reading. An undo toast costs nothing when the action was intended, and still rescues the person who clicked the wrong row. It only works when the action can really be reversed, so the data has to stay recoverable for a while: a soft delete, an archive flag or a copy kept in memory.',
        },
      ],
    },
    {
      id: 'add-an-undo-button',
      heading: 'How do I add an undo button to a toast?',
      blocks: [
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `import { toast } from 'react-boing';

/** Archives a conversation and offers to bring it back. */
function archiveConversation(conversation: Conversation) {
  archive(conversation.id);

  toast.success('Conversation archived', {
    action: {
      label: 'Undo',
      onClick: () => {
        unarchive(conversation.id);
        return { type: 'info', title: 'Conversation restored' };
      },
    },
  });
}`,
        },
        {
          type: 'paragraph',
          text: 'When `onClick` returns a patch, the toast morphs into it and its buttons go away. Here it becomes an info toast, which closes after the usual 5 seconds. If `onClick` returns nothing, the toast closes. Add a `secondary` button for a second choice; it sits before the main one.',
        },
      ],
    },
    {
      id: 'async-undo',
      heading: 'When undo needs a network request',
      blocks: [
        {
          type: 'paragraph',
          text: '`onClick` returns its patch right away, so for a slow undo return a loading state and update the toast when the request finishes:',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `const id = toast.success('File deleted', {
  action: {
    label: 'Undo',
    onClick: () => {
      restoreFile(fileId).then(
        () => toast.update(id, { type: 'success', title: 'File restored' }),
        () => toast.update(id, { type: 'error', title: 'Could not restore the file' }),
      );
      return { type: 'loading', title: 'Restoring…' };
    },
  },
});`,
        },
      ],
    },
    {
      id: 'how-long-to-keep-it-open',
      heading: 'How long should an undo toast stay?',
      blocks: [
        {
          type: 'paragraph',
          text: 'By default a toast with a button stays until it is used or dismissed. That is the safe choice: a toast that vanishes after a few seconds takes the undo with it, which is hard on people who read slowly, use a screen reader or reach the button by keyboard. WCAG 2.2.1 (Timing Adjustable) asks that time limits like this can be turned off, adjusted or extended.',
        },
        {
          type: 'paragraph',
          text: 'If you do set a `duration`, a slim bar along the bottom counts down the remaining time. Hovering the toast or focusing it with the keyboard pauses the timer, and <kbd>Alt</kbd>+<kbd>T</kbd> moves focus straight to the Undo button.',
        },
        {
          type: 'code',
          label: 'TypeScript',
          lang: 'ts',
          code: `toast.success('Label removed', {
  duration: 8000,
  action: {
    label: 'Undo',
    onClick: () => {
      restoreLabel();
    },
  },
});`,
        },
        {
          type: 'paragraph',
          text: 'In this version `onClick` returns nothing, so the toast simply closes after the undo.',
        },
      ],
    },
    {
      id: 'when-to-confirm',
      heading: 'When a confirm dialog is still right',
      blocks: [
        {
          type: 'list',
          items: [
            'The action cannot be reversed, such as sending an email, charging a card or deleting data for good.',
            'Other people see the effect immediately, like a message posted to a channel or a notification sent to a team.',
            'The action is large, such as removing a whole project, where a mistake would be costly to notice late.',
          ],
        },
        {
          type: 'paragraph',
          text: 'For everything else (archiving, moving, hiding, removing a tag) act first and offer undo.',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'When does an undo toast go away?',
      a: 'Not by default. A toast with a button stays until it is used or dismissed. Pass a `duration` to give it a timer, and a countdown line appears.',
    },
    {
      q: 'Can keyboard users reach the Undo button?',
      a: 'Yes. Pressing Alt+T moves focus to the first button in the toast, and focusing it pauses the timer.',
    },
    {
      q: 'What happens after the user clicks Undo?',
      a: 'If `onClick` returns a patch, the toast morphs into it and the buttons disappear. If it returns nothing, the toast closes.',
    },
    {
      q: 'Does pressing Escape trigger undo?',
      a: 'No. Escape dismisses the toast without running its action, so the original change stays in place.',
    },
  ],
  related: ['/loading-toast/', '/toast-accessibility/', '/toast-notification-ux/', '/docs/'],
});
