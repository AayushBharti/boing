'use client';
// The library source has no "use client" banner (only the built package does), so the app wraps it here.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Toaster as BoingToaster, type Position, toast } from 'react-boing';
import { hasStageTarget, useStageTarget } from '@/lib/stage-target';

/** Where the site's toasts appear until a visitor moves them; preview stages and the home picker restore it when they leave. */
export const SITE_POSITION: Position = 'bottom-right';
/** The site plays the library's built-in status tones: every toast here follows a click, so none sounds unprompted. */
export const SITE_SOUND = true;

/**
 * The app's one Toaster. Renders in place (layout puts it directly in body) or, while a preview stage is registered
 * (components/playground/use-stage-toaster.ts), portals into that stage; toasts live in the store, so they survive the
 * move. On first mount it sets SITE_POSITION, unless a stage already owns the toaster (a page loaded straight into the
 * playground), so the stage's own position is never overridden. Returns the toaster element or its portal.
 */
export function Toaster() {
  const target = useStageTarget();
  useEffect(() => {
    if (!hasStageTarget()) {
      toast.configure({ position: SITE_POSITION, sound: SITE_SOUND });
    }
  }, []);
  return target ? createPortal(<BoingToaster />, target) : <BoingToaster />;
}
