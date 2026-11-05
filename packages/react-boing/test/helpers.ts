import { vi } from 'vitest';
import { toast } from '../src/core/store.ts';

/**
 * Returns the shared store to its defaults: every toast removed, default
 * position, theme, held mode and labels, sound off, and no injected sheet.
 * Requires fake timers. Returns nothing.
 */
export function resetToast(): void {
  toast.dismiss(undefined, { immediate: true });
  vi.advanceTimersByTime(300);
  toast.configure({
    position: 'top-center',
    theme: 'system',
    held: 'replace',
    sound: false,
    labels: { region: 'Notifications', dismiss: 'Dismiss notification' },
  });
  for (const sheet of document.querySelectorAll('style[data-toast]')) {
    sheet.remove();
  }
}

/** Returns every element matching `selector` in the document. */
export function all(selector: string): Element[] {
  return [...document.querySelectorAll(selector)];
}

/** Returns the first element matching `selector`, failing loudly when missing. */
export function one(selector: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`missing ${selector}`);
  }
  return el;
}
