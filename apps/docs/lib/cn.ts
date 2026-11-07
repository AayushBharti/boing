import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** tailwind-merge taught the site's own theme tokens (globals.css `@theme`), so it groups and dedupes them correctly. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        'ink-deep', 'ink-2', 'navy', 'blue', 'blue-hot', 'sky', 'paper', 'sunk', 'ink', 'ink-hover', 'text-2', 'line',
        'paper-hover', 'sunk-hover', 'code-bg', 'on-dark', 'on-dark-2',
      ],
      radius: ['btn', 'rail', 'tab', 'nav', 'art', 'card', 'frame'],
      shadow: ['ring', 'card', 'lift', 'frame'],
      ease: ['hover', 'out-expo', 'in-out'],
    },
  },
});

/** Joins class names (strings, conditionals, arrays) and resolves Tailwind conflicts, last one wins. Returns the class string. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
