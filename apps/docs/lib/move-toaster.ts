import { type Position, toast } from 'react-boing';

/*
 * Moving the app's one toaster to another corner without a toast jumping across the screen: the open toasts leave from
 * where they are, and only once none is left does the new position apply. Used by the home page's position picker and
 * the playground. One move at a time, app-wide; a new move replaces one still waiting.
 */

/** Stops the move that is waiting for toasts to leave; undefined when none is. */
let cancel: (() => void) | undefined;

/** A stuck exit never leaves a move hanging: after this many ms it lands anyway. */
const FALLBACK_MS = 1200;

/** Cancels a move still waiting for the old toasts to leave (its `then` never runs). Returns nothing. */
export function cancelToasterMove(): void {
  cancel?.();
  cancel = undefined;
}

/** Whether a move is waiting for toasts to leave (callers hold new toasts until it lands). Returns a boolean. */
export function isToasterMoving(): boolean {
  return cancel !== undefined;
}

/**
 * Dismisses every toast, waits until all have left, then sets `position` and calls `then` (typically to show one toast
 * at the new spot). Runs at once when no toast is on screen. Returns nothing.
 */
export function moveToaster(position: Position, then: () => void): void {
  cancelToasterMove();
  /** Applies the position once the screen is clear. Returns nothing. */
  const arrive = () => {
    cancelToasterMove();
    toast.configure({ position });
    then();
  };
  if (toast.getState().toasts.length === 0) {
    arrive();
    return;
  }
  toast.dismiss();
  const unsubscribe = toast.subscribe(() => {
    if (toast.getState().toasts.length === 0) {
      arrive();
    }
  });
  const fallback = setTimeout(arrive, FALLBACK_MS);
  cancel = () => {
    unsubscribe();
    clearTimeout(fallback);
  };
}
