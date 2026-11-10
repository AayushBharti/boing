'use client';

import { toast } from 'react-boing';
import type { CopyResult } from './clipboard';

/** What a copy toast says: the success title, and the hint shown when the clipboard is refused. */
export interface CopyToastText {
  copied: string;
  /** How to copy by hand, e.g. "The code is selected. Press Ctrl+C or ⌘C." */
  failHint: string;
}

/**
 * Shows the outcome of a copy as a real toast (the site's own library doing the confirming): success with `copied`, or
 * an error with `failHint`. The toast is also the screen-reader announcement. Returns nothing.
 */
export function toastCopy(result: CopyResult, { copied, failHint }: CopyToastText): void {
  if (result.ok) {
    toast.success(copied);
  } else {
    toast.error('Could not copy', { description: failHint });
  }
}
