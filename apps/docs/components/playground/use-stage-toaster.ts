import { type RefObject, useLayoutEffect } from 'react';
import { type Theme, toast } from 'react-boing';
import { SITE_POSITION, SITE_SOUND } from '@/components/toaster';
import { registerStageTarget } from '@/lib/stage-target';

interface StageToasterOptions {
  /** Toast theme while the stage is mounted (e.g. 'light' on a dark stage). Default: keep the current theme. */
  theme?: Theme;
}

/**
 * Shows the app's real toaster inside a preview stage: registers `target` so components/toaster.tsx portals the
 * `.boing-viewport` into it (globals.css lays it over that element; set `--stage-toast-top` on it to place the toast),
 * and configures the toaster for previews (top-centre, one held toast, the site's sound setting, region "Toast preview"). Put
 * `data-toast-stage` on the target element. On unmount it dismisses the preview toasts and restores the site's
 * settings (theme and labels as they were, SITE_POSITION, `held: 'replace'`, SITE_SOUND). Returns nothing.
 */
export function useStageToaster(target: RefObject<HTMLElement | null>, { theme }: StageToasterOptions = {}): void {
  useLayoutEffect(() => {
    const prev = toast.getState();
    toast.configure({ position: 'top-center', labels: { region: 'Toast preview' }, held: 'replace', sound: SITE_SOUND, ...(theme && { theme }) });
    const unregister = target.current ? registerStageTarget(target.current) : undefined;
    return () => {
      unregister?.();
      toast.dismiss();
      toast.configure({ theme: prev.theme, position: SITE_POSITION, labels: prev.labels, held: 'replace', sound: SITE_SOUND });
    };
  }, [target, theme]);
}
