/*
 * Pieces of the segmented control on the tabs rail (DESIGN.md §2 Tabs): the playground's `Segmented`
 * (role="radiogroup") and its roving-focus keys, which the home page's position picker (PositionArt) reuses.
 */

/** The rail: 3px inset around the options, radius 13. Add the rail colour per context. */
export const RAIL = 'relative rounded-rail p-[3px]';

/** The white chip that slides under the selected option (.35s expo). Add its left edge and transition-property. */
export const RAIL_CHIP =
  'absolute top-[3px] bottom-[3px] rounded-tab bg-white shadow-[0_1px_2px_rgb(5_10_23/0.08),0_0_0_1px_rgb(5_10_23/0.04)] duration-[.35s] ease-out-expo motion-reduce:transition-none';

/** One option on the rail: 32px tall, 14px medium text that turns ink on hover. Add padding and the selected-state colour. */
export const RAIL_OPTION = 'relative min-h-8 cursor-pointer rounded-tab text-[14px] font-medium transition-colors duration-(--t-out) ease-hover hover:text-ink';

/**
 * Roving-focus target for a key press on a rail of `last + 1` options with `index` selected: arrows move one step and
 * wrap (Right/Down forward, Left/Up back), Home/End jump to the ends. Returns the new index, or undefined for other keys.
 */
export function rovingIndex(key: string, index: number, last: number): number | undefined {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return index === last ? 0 : index + 1;
    case 'ArrowLeft':
    case 'ArrowUp':
      return index === 0 ? last : index - 1;
    case 'Home':
      return 0;
    case 'End':
      return last;
    default:
      return undefined;
  }
}
