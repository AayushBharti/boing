/** One public page: its URL path, social-card slug, title and a one-line tagline. */
export interface PageEntry {
  slug: string;
  path: string;
  title: string;
  tagline: string;
}

/** Every public page. Feeds the sitemap and the social cards so titles never drift. */
export const PAGES: readonly PageEntry[] = [
  { slug: 'home', path: '/', title: 'Boing: animated spring toasts for React', tagline: 'Toasts that feel alive.' },
  { slug: 'docs', path: '/docs/', title: 'Boing docs: install and use spring-physics toasts', tagline: 'Setup, options, styling, sound and accessibility.' },
  { slug: 'playground', path: '/playground/', title: 'Toast playground: style and copy Boing toast CSS', tagline: 'Pick a style, tweak it, copy the code.' },
  { slug: 'react-toast', path: '/react-toast/', title: 'React toast notifications: install and use Boing', tagline: 'One component and one function call.' },
  { slug: 'nextjs-toast', path: '/nextjs-toast/', title: 'Next.js toast notifications in the App Router (Boing)', tagline: 'Toasts in a server-first app.' },
  { slug: 'shadcn-toast', path: '/shadcn-toast/', title: 'shadcn/ui toast: use Boing in a shadcn project', tagline: 'Fits the shadcn look out of the box.' },
  { slug: 'sonner-alternative', path: '/sonner-alternative/', title: 'Sonner alternative that shows one toast at a time', tagline: 'One toast that morphs instead of a stack.' },
  { slug: 'react-hot-toast-alternative', path: '/react-hot-toast-alternative/', title: 'react-hot-toast alternative with spring physics', tagline: 'Same calls, springier motion.' },
  { slug: 'loading-toast', path: '/loading-toast/', title: 'Loading toast: show progress, then success or error', tagline: 'One toast from loading to done.' },
  { slug: 'undo-toast', path: '/undo-toast/', title: 'Undo toast: let users reverse actions instead of confirming', tagline: 'Act first, offer undo.' },
  { slug: 'toast-notification-ux', path: '/toast-notification-ux/', title: 'Toast notification UX: when to use one, how long to show', tagline: 'When a toast helps and when it gets in the way.' },
  { slug: 'toast-vs-snackbar', path: '/toast-vs-snackbar/', title: 'Toast vs snackbar: is there a difference?', tagline: 'Two names, one pattern.' },
  { slug: 'toast-accessibility', path: '/toast-accessibility/', title: 'Accessible toast notifications: live regions, keyboard', tagline: 'Toasts screen readers and keyboards can use.' },
  { slug: 'react-toast-animation', path: '/react-toast-animation/', title: 'React toast animation: spring physics, morphing and reduced motion', tagline: 'Springs, morphing in place and reduced motion.' },
];

/** Page entry for a social-card slug, or undefined when no page has it. */
export function pageBySlug(slug: string): PageEntry | undefined {
  return PAGES.find((p) => p.slug === slug);
}
