'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type CopyResult = { ok: true } | { ok: false; reason: 'empty' | 'denied' };
export type CopyStatus = 'idle' | 'copied' | 'failed';

/** How long a copy button shows "Copied" (or its failure state) before returning to idle. */
const RESET_MS = 1600;

/**
 * Writes `text` to the clipboard. Returns `{ ok: true }`, or `{ ok: false, reason }`: 'empty' when there is nothing to
 * copy, 'denied' when the Clipboard API is missing or refused.
 */
export async function copyText(text: string): Promise<CopyResult> {
  if (!text) {
    return { ok: false, reason: 'empty' };
  }
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return { ok: false, reason: 'denied' };
  }
  try {
    await navigator.clipboard.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'denied' };
  }
}

interface UseCopyOptions {
  /** Node to select when copying fails, so the reader can copy by hand. */
  selectOnFail?: () => Node | null | undefined;
}

/**
 * Copy-button state: `copy()` copies `getText()`, sets `status` to 'copied' or 'failed' (selecting `selectOnFail()` on
 * failure) and resets it to 'idle' after 1600ms. `copy()` resolves to the CopyResult so the caller can report it.
 * Returns `{ status, copy }`.
 */
export function useCopy(getText: () => string, { selectOnFail }: UseCopyOptions = {}): { status: CopyStatus; copy: () => Promise<CopyResult> } {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ getText, selectOnFail });
  useEffect(() => {
    latest.current = { getText, selectOnFail };
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    const result = await copyText(latest.current.getText());
    if (!result.ok) {
      const node = latest.current.selectOnFail?.();
      if (node) {
        getSelection()?.selectAllChildren(node);
      }
    }
    setStatus(result.ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), RESET_MS);
    return result;
  }, []);

  return { status, copy };
}
