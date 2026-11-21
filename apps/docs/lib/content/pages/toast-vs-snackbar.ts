import { definePage } from '../define';

/** Guide: toast versus snackbar, where the names come from, how conventions differ and what to call yours. */
export default definePage({
  slug: 'toast-vs-snackbar',
  heading: 'Toast vs snackbar: two names for one pattern',
  description:
    'Toast vs snackbar: both are brief messages that appear and go away. Where each name comes from, the small differences in convention and which name to use.',
  lead:
    'A toast and a snackbar are the same pattern: a short message that appears near the edge of the screen and disappears on its own. “Snackbar” is the name Material Design uses; most web libraries say “toast”. The differences are conventions, not separate components.',
  published: '2026-11-21',
  intro: [{ type: 'demo', demos: ['undo'] }],
  sections: [
    {
      id: 'where-the-names-come-from',
      heading: 'Where do the names come from?',
      blocks: [
        {
          type: 'paragraph',
          text: '“Toast” is usually explained as bread popping up from a toaster, the way the message pops up from the edge. Android has long had a `Toast` class for brief messages. Google’s Material Design later introduced the “snackbar”, a similar bar that can also carry one action, and Material libraries on the web, such as MUI, name their component `Snackbar`.',
        },
        {
          type: 'paragraph',
          text: 'Elsewhere on the web, “toast” stuck: most React libraries, including Sonner, react-hot-toast and Boing, use it.',
        },
      ],
    },
    {
      id: 'differences-in-convention',
      heading: 'What differs in practice?',
      blocks: [
        {
          type: 'table',
          label: 'Toast and snackbar conventions',
          head: ['', 'Snackbar (Material)', 'Toast (typical web library)'],
          rows: [
            ['Position', 'Bottom of the screen', 'Any corner or edge, often top or bottom'],
            ['Action', 'At most one, as a text button', 'Varies: none, one or two buttons'],
            ['How many', 'One at a time', 'Often a stack, sometimes one at a time'],
            ['Types', 'Usually neutral, no status icon', 'Often success, error, warning, info and loading'],
          ],
        },
        {
          type: 'paragraph',
          text: 'These are habits, not rules. Plenty of toast libraries show one message at a time, and plenty of snackbars sit at the top. Boing, for instance, keeps one toast on screen like a snackbar, while adding status icons and up to two buttons.',
        },
      ],
    },
    {
      id: 'what-to-call-it',
      heading: 'Which name should I use?',
      blocks: [
        {
          type: 'list',
          items: [
            'In a Material-based app, say “snackbar” so the code matches the design system.',
            'Everywhere else, “toast” is the more common word in libraries, issues and search results.',
            'Pick one name and use it in code, design files and copy, so nobody wonders whether they are two things.',
          ],
        },
        {
          type: 'paragraph',
          text: 'Users do not see either word, so the choice only matters for your team. What matters to users is how the message behaves: see [toast notification UX](/toast-notification-ux/).',
        },
      ],
    },
    {
      id: 'same-accessibility-needs',
      heading: 'Same accessibility needs',
      blocks: [
        {
          type: 'paragraph',
          text: 'Whatever you call it, the message must be announced by screen readers, reachable by keyboard when it has a button, and on screen long enough to read. The [toast accessibility guide](/toast-accessibility/) covers each of these.',
        },
      ],
    },
  ],
  faq: [
    {
      q: 'Are snackbars and toasts different components?',
      a: 'Yes, in all the ways that matter. Both are brief messages that appear and go away. Snackbar is the Material Design name.',
    },
    {
      q: 'Can a toast have an action button like a snackbar?',
      a: 'Yes. Many toast libraries support buttons. In Boing you pass an `action`, and optionally a `secondary` button.',
    },
    {
      q: 'Should I use MUI Snackbar or a toast library?',
      a: 'If your app is built on MUI and follows Material Design, its Snackbar fits in without extra styling. Otherwise a toast library may suit your design better.',
    },
  ],
  related: ['/toast-notification-ux/', '/toast-accessibility/', '/react-toast/'],
});
