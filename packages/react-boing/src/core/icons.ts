import type { ToastIcons, ToastType } from './types.ts';

/**
 * Full circle of radius 9 around (12, 12), drawn clockwise as two half arcs
 * that start and end at the top (12, 3). Every glyph begins with it so the
 * loading arc can close into it in place.
 */
const RING = 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18';

/** Glyph outlines per type on a 24-unit canvas; stroked, never filled. Mutable via `setIcons`. */
export const ICONS: Record<ToastType, string[]> = {
  success: [RING, 'M7.9 12.4L10.9 15.4L16.2 9.4'],
  error: [RING, 'M9.3 9.3L14.7 14.7', 'M14.7 9.3L9.3 14.7'],
  warning: [RING, 'M12 7.6V12.8', 'M12 16.3h.01'],
  info: [RING, 'M12 11V16.2', 'M12 7.8h.01'],
  loading: [RING],
};

/** Outlines of the close button's ×. */
export const CLOSE_ICON: readonly string[] = ['M6 6L18 18', 'M18 6L6 18'];

/**
 * Replaces the outlines of each given type with a copy of the given list.
 * Empty or missing lists are ignored. Returns nothing.
 */
export function setIcons(icons: ToastIcons): void {
  for (const type of Object.keys(ICONS) as ToastType[]) {
    const paths = icons[type];
    if (Array.isArray(paths) && paths.length > 0) {
      ICONS[type] = [...paths];
    }
  }
}
