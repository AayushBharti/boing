import { definePage } from '../define';

/** Guide: accessible toast notifications, live regions, keyboard access, timing, reduced motion and labels. */
export default definePage({
  slug: 'toast-accessibility',
  heading: 'Accessible toast notifications',
  description:
    'How to build accessible toast notifications: polite and assertive live regions, no focus stealing, Escape and Alt+T, paused timers, WCAG timing and motion.',
  lead:
    'An accessible toast is announced by screen readers without moving focus, can be reached and dismissed from the keyboard, stays long enough to read and use, and respects reduced motion. Boing handles all of this with its default `<Toaster />`; this page explains each part.',
  published: '2026-11-21',
  intro: [{ type: 'demo', demos: ['success', 'error', 'undo'] }],
  sections: [
    {
      id: 'live-regions',
      heading: 'How do screen readers hear a toast?',
      blocks: [
        {
          type: 'paragraph',
          text: 'Through live regions: elements the screen reader watches and reads out when their text changes. The region has to exist on the page before the message goes into it, otherwise many screen readers miss the first announcement.',
        },
        {
          type: 'list',
          items: [
            'Boing renders two hidden regions as soon as the Toaster mounts: a `role="status"` region (polite) and a `role="alert"` region (assertive).',
            'Errors go to the alert region, which interrupts what the screen reader is saying. Everything else goes to the polite status region, which waits for a pause.',
            'The visible toast has no live role of its own, so each message is read once, not twice.',
            'The same message sent twice in a row is still read again.',
            'Progress bar updates stay silent, so a fast upload does not flood the user with announcements.',
          ],
        },
        {
          type: 'paragraph',
          text: 'This is what WCAG 4.1.3 (Status Messages) asks for: status updates announced without taking focus.',
        },
      ],
    },
    {
      id: 'focus-and-keyboard',
      heading: 'Do not steal focus; make the toast reachable',
      blocks: [
        {
          type: 'paragraph',
          text: 'Showing a toast never moves focus, so the user keeps typing or tabbing where they were. A toast with a button still has to be reachable, though, and tabbing through the whole page to find it is not reasonable.',
        },
        {
          type: 'table',
          label: 'Keyboard shortcuts',
          head: ['Key', 'What it does'],
          rows: [
            ['<kbd>Alt</kbd>+<kbd>T</kbd>', 'Moves focus to the toast’s first button, or to the toast itself if it has none.'],
            ['<kbd>Esc</kbd>', 'Dismisses toasts, unless focus is in a dialog, menu, listbox or form field, where Escape belongs to that control.'],
            ['<kbd>Tab</kbd>', 'Moves between the toast’s buttons. They are in the tab order only while the toast is open.'],
          ],
        },
        {
          type: 'paragraph',
          text: 'Toasts that stay on screen get a close button labelled “Dismiss notification” unless they already have a secondary button. Buttons have a hit area at least 44px tall.',
        },
      ],
    },
    {
      id: 'timing',
      heading: 'Give people enough time',
      blocks: [
        {
          type: 'paragraph',
          text: 'A toast that disappears on a timer is a time limit. WCAG 2.2.1 (Timing Adjustable) asks that users can turn such limits off, adjust or extend them, and 2.2.2 (Pause, Stop, Hide) covers content that changes on its own. Boing’s defaults are built around that:',
        },
        {
          type: 'list',
          items: [
            'Errors and toasts with a button have no timer. They stay until handled.',
            'Hovering a toast, or focusing it with the keyboard, pauses every timer. Moving away resumes it.',
            'Short confirmations close after 5 seconds. They repeat what is already visible on the page, so missing one costs nothing.',
          ],
        },
        {
          type: 'paragraph',
          text: 'If you give an undo toast a `duration`, keep it generous. The [undo guide](/undo-toast/) has more on this.',
        },
      ],
    },
    {
      id: 'reduced-motion',
      heading: 'Respect reduced motion',
      blocks: [
        {
          type: 'paragraph',
          text: 'When the system asks for reduced motion, toasts skip the spring and the squash, appear at their final size and fade in over 0.2 seconds. Icon animations, the loading spinner and the countdown line are off. Nothing needs configuring. On right-to-left pages the reveal direction and countdown line are mirrored.',
        },
      ],
    },
    {
      id: 'labels',
      heading: 'Translate the labels',
      blocks: [
        {
          type: 'paragraph',
          text: 'Boing has two built-in strings: the name of the toast region (“Notifications”) and of the close button (“Dismiss notification”). Translate them with the `labels` prop:',
        },
        {
          type: 'code',
          label: 'TSX',
          lang: 'tsx',
          code: `<Toaster labels={{ region: 'Notificaciones', dismiss: 'Cerrar notificación' }} />`,
        },
        {
          type: 'paragraph',
          text: 'The text of each toast is yours, so it is translated however the rest of your app is. See [accessibility](/docs/#a11y) in the docs for the full list.',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'Should a toast use role alert or role status?',
      a: 'Use status for most messages so the screen reader finishes what it is saying first. Keep alert for errors that need attention now. Boing routes them this way automatically.',
    },
    {
      q: 'Should a toast take keyboard focus when it appears?',
      a: 'No. Moving focus interrupts whatever the user was doing. Let a live region read it out, and give keyboard users a shortcut to jump in when they choose (Boing uses Alt+T).',
    },
    {
      q: 'Is an auto-dismissing toast an accessibility problem?',
      a: 'It can be when the toast holds an action or information found nowhere else. Keep those open until dismissed, and pause timers on hover and focus.',
    },
    {
      q: 'How do I translate the close button label?',
      a: 'Pass `labels={{ region, dismiss }}` to the Toaster, or call `toast.configure({ labels })`.',
    },
  ],
  related: ['/undo-toast/', '/toast-notification-ux/', '/react-toast-animation/', '/docs/'],
});
