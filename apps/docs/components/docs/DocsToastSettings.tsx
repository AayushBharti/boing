'use client';

import { useEffect } from 'react';
import { toast } from 'react-boing';
import { SITE_SOUND } from '@/components/toaster';

/**
 * Applies the docs page's toast settings for the Run buttons on mount: real dark toasts at the top centre, one at a
 * time, silent (resetting sound and position in case another page changed them). Renders nothing.
 */
export function DocsToastSettings(): null {
  useEffect(() => {
    toast.configure({ theme: 'dark', held: 'replace', sound: SITE_SOUND, position: 'top-center' });
  }, []);
  return null;
}
