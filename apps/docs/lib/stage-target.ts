'use client';

import { useSyncExternalStore } from 'react';

/*
 * Which element the app's one toaster renders into. null = its normal place (a direct child of body). A preview stage
 * (home showcase, playground) registers its element while mounted, and components/toaster.tsx portals into it.
 */
let target: HTMLElement | null = null;
const listeners = new Set<() => void>();

/** Notifies every subscriber that the target changed. Returns nothing. */
function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

/** Subscribes to target changes (useSyncExternalStore contract). Returns the unsubscribe function. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Current target for useSyncExternalStore. Returns the element or null. */
function getTarget(): HTMLElement | null {
  return target;
}

/** Server snapshot: no stage during server render. Returns null. */
function getServerTarget(): null {
  return null;
}

/**
 * Makes `el` the element the toaster renders into. Returns a cleanup that clears it again (only if `el` is still the
 * target, so a newer registration is never undone by an older one's cleanup).
 */
export function registerStageTarget(el: HTMLElement): () => void {
  target = el;
  emit();
  return () => {
    if (target === el) {
      target = null;
      emit();
    }
  };
}

/** Whether a preview stage is registered right now (read once, outside render). Returns a boolean. */
export function hasStageTarget(): boolean {
  return target !== null;
}

/** The registered stage element, re-rendering on change. Returns the element, or null when no stage is mounted. */
export function useStageTarget(): HTMLElement | null {
  return useSyncExternalStore(subscribe, getTarget, getServerTarget);
}
