import { setIcons } from './icons.ts';
import { chime } from './sound.ts';
import { setSprings } from './styles.ts';
import type {
  ConfigureOptions,
  HeldMode,
  PromiseMessages,
  ToastItem,
  ToastLabels,
  ToastOptions,
  ToastPatch,
  ToasterState,
  ToastType,
} from './types.ts';

/** Lifecycle timings in milliseconds. */
export const TIMING = { openDelay: 450, closing: 340, exit: 220, duration: 5000 } as const;

/** Labels used until `configure` changes them. */
const DEFAULT_LABELS: ToastLabels = { region: 'Notifications', dismiss: 'Dismiss notification' };

/** Appended to every other announcement so repeated text is read again. */
const NBSP = ' ';

/** Optional fields a patch may remove with `null`. */
const NULLABLE_KEYS = ['progress', 'action', 'secondary', 'meta', 'image', 'className'] as const;

/** Options that make a call distinct, so it is never folded into a repeat. */
const DISTINCT_KEYS = ['id', 'action', 'secondary', 'image', 'meta', 'className'] as const;

type Timer = ReturnType<typeof setTimeout>;

/** Timing bookkeeping kept beside each listed toast. */
interface Clock {
  /** Duration the toast was created or last re-timed with. */
  base: number;
  /** Time left on the life timer (ms). */
  remaining: number;
  /** Whether the toast is paused (hover or focus). */
  paused: boolean;
  /** `Date.now()` when the life timer started, or `null` when it is not running. */
  startedAt: number | null;
  /** Pending life timer. */
  life: Timer | null;
  /** Pending phase transition timer. */
  phase: Timer | null;
}

/** A `show` call waiting its turn in queue mode. */
interface Waiting {
  callerId: string;
  type: ToastType;
  title: string;
  opts: ToastOptions;
  /** Whether the call would stay until dismissed. */
  holding: boolean;
}

/** Fields that decide a toast's automatic duration. */
interface DurationInput {
  type: ToastType;
  action?: unknown;
  secondary?: unknown;
}

/** Returns the lifetime a toast gets when no duration is given: 0 (stays) or 5000 ms. */
function autoDuration({ type, action, secondary }: DurationInput): number {
  const stays = type === 'loading' || type === 'error' || action != null || secondary != null;
  return stays ? 0 : TIMING.duration;
}

/** Returns the lifetime of a new toast: the explicit duration or the automatic one. */
function effectiveDuration(type: ToastType, opts: ToastOptions): number {
  return opts.duration ?? autoDuration({ type, action: opts.action, secondary: opts.secondary });
}

/** Reports whether a toast is visible and not leaving (`enter` or `open`). */
function isOpen(item: ToastItem): boolean {
  return item.phase === 'enter' || item.phase === 'open';
}

/** Reports whether a `show` call carries options that rule out repeat folding. */
function hasDistinctOptions(opts: ToastOptions): boolean {
  return DISTINCT_KEYS.some((key) => opts[key] !== undefined);
}

/** Builds the list item for a new toast, omitting unset optional fields; returns it. */
function buildItem(id: string, type: ToastType, title: string, opts: ToastOptions, duration: number): ToastItem {
  const item: ToastItem = { id, type, title, phase: 'enter', duration, count: 1 };
  if (opts.description !== undefined) item.description = opts.description;
  if (opts.action !== undefined) item.action = opts.action;
  if (opts.secondary !== undefined) item.secondary = opts.secondary;
  if (opts.meta !== undefined) item.meta = opts.meta;
  if (opts.image !== undefined) item.image = opts.image;
  if (opts.progress !== undefined) item.progress = opts.progress;
  if (opts.className !== undefined) item.className = opts.className;
  return item;
}

/** Applies a patch's defined keys to a copy of `item` (`null` removes); returns the copy. */
function patchItem(item: ToastItem, patch: ToastPatch): ToastItem {
  const next: Record<string, unknown> = { ...item };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) {
      continue;
    }
    if (value === null) {
      delete next[key];
    } else {
      next[key] = value;
    }
  }
  return next as unknown as ToastItem;
}

/** Merges a patch into waiting options (`null` removes, `undefined` skipped); returns new options. */
function patchOptions(opts: ToastOptions, patch: ToastPatch): ToastOptions {
  const next: Record<string, unknown> = { ...opts };
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'type' || key === 'title' || value === undefined) {
      continue;
    }
    if (value === null) {
      delete next[key];
    } else {
      next[key] = value;
    }
  }
  return next as ToastOptions;
}

/** Reports whether a patch should be announced (text or type changed, not a bare progress tick). */
function shouldAnnounce(patch: ToastPatch): boolean {
  const changesText = patch.title !== undefined || patch.description !== undefined || patch.type !== undefined;
  const progressOnly = patch.progress !== undefined && patch.type === undefined;
  return changesText && !progressOnly;
}

/** Copies only the label keys whose value is a string; returns the cleaned labels. */
function definedLabels(labels: Partial<ToastLabels>): Partial<ToastLabels> {
  const out: Partial<ToastLabels> = {};
  if (typeof labels.region === 'string') out.region = labels.region;
  if (typeof labels.dismiss === 'string') out.dismiss = labels.dismiss;
  return out;
}

/**
 * Creates an independent toast store. Returns its API: show/shortcuts,
 * promise, update, act, dismiss, pause/resume, configure, subscribe, getState.
 */
export function createToaster() {
  let state: ToasterState = {
    toasts: [],
    position: 'top-center',
    theme: 'system',
    labels: { ...DEFAULT_LABELS },
    status: '',
    alert: '',
  };
  const listeners = new Set<() => void>();
  const clocks = new Map<string, Clock>();
  /** caller id → toast id it controls. */
  const callers = new Map<string, string>();
  /** toast id → the caller id allowed to update it. */
  const owners = new Map<string, string>();
  let queue: Waiting[] = [];
  let sound: boolean | ((type: ToastType) => void) = false;
  let volume = 0.5;
  let held: HeldMode = 'replace';
  let counter = 0;
  let nbsp = false;
  let releasing = false;

  /** Publishes a new state object and notifies listeners; returns nothing. */
  function commit(changes: Partial<ToasterState>): void {
    state = { ...state, ...changes };
    for (const listener of [...listeners]) {
      listener();
    }
  }

  /** Returns the listed toast with `id`, or undefined. */
  function findItem(id: string): ToastItem | undefined {
    return state.toasts.find((t) => t.id === id);
  }

  /** Returns the toast list with `item` swapped in by id. */
  function withItem(item: ToastItem): ToastItem[] {
    return state.toasts.map((t) => (t.id === item.id ? item : t));
  }

  /** Reports whether a toast waits for the user: base duration 0 and not loading. */
  function isHeld(item: ToastItem): boolean {
    return clocks.get(item.id)?.base === 0 && item.type !== 'loading';
  }

  /** Plays the configured sound for `type`; returns nothing. */
  function playSound(type: ToastType): void {
    if (typeof sound === 'function') {
      sound(type);
    } else if (sound === true) {
      chime(type, volume);
    }
  }

  /** Plays the sound and builds the live-region text; returns the state fields to change. */
  function announce(item: ToastItem): Partial<ToasterState> {
    playSound(item.type);
    let text = item.description ? `${item.title}. ${item.description}` : item.title;
    if (nbsp) {
      text += NBSP;
    }
    nbsp = !nbsp;
    return item.type === 'error' ? { alert: text } : { status: text };
  }

  /** Clears a pending timer slot of a clock; returns nothing. */
  function clearClockTimer(clock: Clock, slot: 'life' | 'phase'): void {
    const timer = clock[slot];
    if (timer !== null) {
      clearTimeout(timer);
      clock[slot] = null;
    }
  }

  /** Stops the life timer and deducts the time already spent; returns nothing. */
  function stopLife(id: string): void {
    const clock = clocks.get(id);
    if (!clock || clock.life === null) {
      return;
    }
    clearClockTimer(clock, 'life');
    if (clock.startedAt !== null) {
      clock.remaining = Math.max(0, clock.remaining - (Date.now() - clock.startedAt));
      clock.startedAt = null;
    }
  }

  /** Starts the life timer when the toast is open, not paused and has time left; returns nothing. */
  function startLife(id: string): void {
    stopLife(id);
    const clock = clocks.get(id);
    const item = findItem(id);
    if (!clock || !item || item.phase !== 'open' || clock.paused || clock.remaining <= 0) {
      return;
    }
    clock.startedAt = Date.now();
    clock.life = setTimeout(() => {
      clock.life = null;
      clock.startedAt = null;
      dismissToast(id, false);
    }, clock.remaining);
  }

  /** Sets a toast's phase and publishes it; returns nothing. */
  function setPhase(id: string, phase: ToastItem['phase']): void {
    const item = findItem(id);
    if (item) {
      commit({ toasts: withItem({ ...item, phase }) });
    }
  }

  /** Removes a toast and everything tracking it, then releases the queue; returns nothing. */
  function removeToast(id: string): void {
    forgetToast(id);
    releaseQueue();
  }

  /** Drops a toast from the list with its timers, owner and caller mappings; returns nothing. */
  function forgetToast(id: string): void {
    const clock = clocks.get(id);
    if (clock) {
      clearClockTimer(clock, 'life');
      clearClockTimer(clock, 'phase');
    }
    clocks.delete(id);
    owners.delete(id);
    for (const [caller, target] of callers) {
      if (target === id) {
        callers.delete(caller);
      }
    }
    commit({ toasts: state.toasts.filter((t) => t.id !== id) });
  }

  /** Moves a toast to `exit` and schedules its removal; returns nothing. */
  function startExit(id: string, clock: Clock): void {
    setPhase(id, 'exit');
    clock.phase = setTimeout(() => removeToast(id), TIMING.exit);
  }

  /** Dismisses one toast by its id (closing then exit, or straight to exit); returns nothing. */
  function dismissToast(id: string, immediate: boolean): void {
    const item = findItem(id);
    const clock = clocks.get(id);
    if (!item || !clock || item.phase === 'exit' || (item.phase === 'closing' && !immediate)) {
      return;
    }
    clearClockTimer(clock, 'phase');
    clearClockTimer(clock, 'life');
    clock.startedAt = null;
    if (immediate) {
      startExit(id, clock);
      return;
    }
    setPhase(id, 'closing');
    clock.phase = setTimeout(() => startExit(id, clock), TIMING.closing);
  }

  /** Shows the first waiting call once nothing is open; returns nothing. */
  function releaseQueue(): void {
    const next = queue[0];
    if (!next || state.toasts.some(isOpen)) {
      return;
    }
    queue = queue.slice(1);
    releasing = true;
    try {
      show(next.type, next.title, { ...next.opts, id: next.callerId });
    } finally {
      releasing = false;
    }
  }

  /** Picks the open toast a new call should morph, per the held mode; returns it or undefined. */
  function takeoverTarget(holding: boolean): ToastItem | undefined {
    const open = state.toasts.filter(isOpen);
    const last = open.at(-1);
    if (held !== 'list' || !last) {
      return last;
    }
    if (!holding) {
      return open.filter((t) => !isHeld(t)).at(-1);
    }
    return isHeld(last) ? undefined : last;
  }

  /** Folds a call into the newest toast when it is an identical repeat; returns its id or null. */
  function foldRepeat(type: ToastType, title: string, opts: ToastOptions): string | null {
    if (hasDistinctOptions(opts)) {
      return null;
    }
    const last = state.toasts.at(-1);
    const sameText = last && last.title === title && last.description === opts.description;
    if (!last || !sameText || last.type !== type || !isOpen(last)) {
      return null;
    }
    const clock = clocks.get(last.id);
    if (clock) {
      stopLife(last.id);
      clock.remaining = clock.base;
    }
    commit({ toasts: withItem({ ...last, count: last.count + 1 }) });
    startLife(last.id);
    return last.id;
  }

  /**
   * Applies a patch to a listed toast: sets fields, re-times, restarts the
   * life timer and announces when needed. `count` optionally resets the
   * repeat count. Returns nothing.
   */
  function applyPatch(id: string, patch: ToastPatch, count?: number): void {
    const item = findItem(id);
    const clock = clocks.get(id);
    if (!item || !clock) {
      return;
    }
    stopLife(id);
    let next = patchItem(item, patch);
    if (count !== undefined) {
      next.count = count;
    }
    const retime = patch.duration !== undefined || patch.type !== undefined || patch.action !== undefined || patch.secondary !== undefined;
    if (retime) {
      clock.remaining = patch.duration ?? autoDuration(next);
      clock.base = clock.remaining;
      next = { ...next, duration: clock.remaining };
    }
    const spoken = shouldAnnounce(patch) ? announce(next) : {};
    commit({ ...spoken, toasts: withItem(next) });
    startLife(id);
  }

  /** Creates a brand-new toast, schedules its opening and announces it; returns its id. */
  function createToast(id: string, type: ToastType, title: string, opts: ToastOptions): string {
    const duration = effectiveDuration(type, opts);
    const item = buildItem(id, type, title, opts, duration);
    const clock: Clock = { base: duration, remaining: duration, paused: false, startedAt: null, life: null, phase: null };
    clocks.set(id, clock);
    owners.set(id, id);
    callers.set(id, id);
    clock.phase = setTimeout(() => {
      clock.phase = null;
      if (findItem(id)?.phase === 'enter') {
        setPhase(id, 'open');
        startLife(id);
      }
    }, TIMING.openDelay);
    commit({ ...announce(item), toasts: [...state.toasts, item] });
    return id;
  }

  /** Shows a toast (or folds, queues or morphs it per the rules); returns the caller id. */
  function show(type: ToastType, title: string, opts: ToastOptions = {}): string {
    const repeat = foldRepeat(type, title, opts);
    if (repeat !== null) {
      return repeat;
    }
    let callerId = opts.id;
    if (callerId === undefined) {
      counter += 1;
      callerId = `toast-${counter}`;
    }
    const holding = effectiveDuration(type, opts) === 0;

    // An explicit id that is already listed must never produce a second toast
    // with that id: a live one is morphed, a leaving one is dropped first.
    const sameId = findItem(callerId);
    if (sameId && isOpen(sameId)) {
      morph(sameId, callerId, type, title, opts);
      return callerId;
    }
    if (sameId) {
      forgetToast(sameId.id);
    }

    if (held === 'queue' && !releasing) {
      const blocked = queue.length > 0 || state.toasts.some((t) => isOpen(t) && isHeld(t));
      if (blocked) {
        queue = [...queue, { callerId, type, title, opts: { ...opts }, holding }];
        return callerId;
      }
    }

    const target = takeoverTarget(holding);
    if (!target) {
      return createToast(callerId, type, title, opts);
    }
    morph(target, callerId, type, title, opts);
    return callerId;
  }

  /** Hands a live toast to a new caller and patches it with the call's content; returns nothing. */
  function morph(target: ToastItem, callerId: string, type: ToastType, title: string, opts: ToastOptions): void {
    callers.set(callerId, target.id);
    owners.set(target.id, callerId);
    const patch: ToastPatch = {
      type,
      title,
      description: opts.description ?? '',
      action: opts.action ?? null,
      secondary: opts.secondary ?? null,
      meta: opts.meta ?? null,
      image: opts.image ?? null,
      className: opts.className ?? null,
      progress: opts.progress ?? null,
    };
    if (opts.duration !== undefined) {
      patch.duration = opts.duration;
    }
    applyPatch(target.id, patch, 1);
  }

  /** Updates the toast a caller controls, or the call it has waiting; returns nothing. */
  function update(callerId: string, patch: ToastPatch): void {
    const waiting = queue.find((w) => w.callerId === callerId);
    if (waiting) {
      waiting.type = patch.type ?? waiting.type;
      waiting.title = patch.title ?? waiting.title;
      waiting.opts = patchOptions(waiting.opts, patch);
      waiting.holding = effectiveDuration(waiting.type, waiting.opts) === 0;
      return;
    }
    const id = callers.get(callerId) ?? callerId;
    if (owners.get(id) !== callerId) {
      return;
    }
    applyPatch(id, patch);
  }

  /** Runs a toast button; a returned patch morphs the toast, anything else dismisses it. Returns nothing. */
  function act(id: string, which: 'action' | 'secondary' = 'action'): void {
    const button = findItem(id)?.[which];
    if (!button) {
      return;
    }
    const result = button.onClick();
    if (result !== null && typeof result === 'object') {
      applyPatch(id, { action: null, secondary: null, ...result });
    } else {
      dismissToast(id, false);
    }
  }

  /** Dismisses one toast (by caller or toast id), a waiting call, or everything. Returns nothing. */
  function dismiss(id?: string, opts: { immediate?: boolean } = {}): void {
    const immediate = opts.immediate === true;
    if (id === undefined) {
      queue = [];
      for (const item of state.toasts) {
        dismissToast(item.id, immediate);
      }
      return;
    }
    if (queue.some((w) => w.callerId === id)) {
      queue = queue.filter((w) => w.callerId !== id);
      return;
    }
    dismissToast(callers.get(id) ?? id, immediate);
  }

  /** Returns the ids `pause`/`resume` act on: one resolved id or every known toast. */
  function targets(id?: string): string[] {
    return id === undefined ? [...clocks.keys()] : [callers.get(id) ?? id];
  }

  /** Pauses the life timer of one toast or all toasts; returns nothing. */
  function pause(id?: string): void {
    for (const key of targets(id)) {
      const clock = clocks.get(key);
      if (clock) {
        clock.paused = true;
        stopLife(key);
      }
    }
  }

  /** Resumes the life timer of one toast or all toasts; returns nothing. */
  function resume(id?: string): void {
    for (const key of targets(id)) {
      const clock = clocks.get(key);
      if (clock) {
        clock.paused = false;
        startLife(key);
      }
    }
  }

  /** Applies store-wide settings in the documented order and publishes; returns nothing. */
  function configure(c: ConfigureOptions): void {
    if (c.springs !== undefined) setSprings(c.springs);
    if (c.held !== undefined) held = c.held;
    if (c.icons !== undefined) setIcons(c.icons);
    if (c.sound !== undefined) sound = c.sound;
    if (c.volume !== undefined) volume = c.volume;
    const changes: Partial<ToasterState> = {};
    if (c.position !== undefined) changes.position = c.position;
    if (c.theme !== undefined) changes.theme = c.theme;
    if (c.labels !== undefined) changes.labels = { ...state.labels, ...definedLabels(c.labels) };
    commit(changes);
  }

  /** Returns a message string, or its function's result for `input`; throws what the function throws. */
  function message<V>(m: string | ((input: V) => string), input: V): string {
    return typeof m === 'function' ? m(input) : m;
  }

  /** Turns a promise's loading toast into its error toast; falls back to 'Error' if the message throws. Returns nothing. */
  function settleError<T>(callerId: string, m: PromiseMessages<T>, reason: unknown): void {
    let title = 'Error';
    try {
      title = message(m.error, reason);
    } catch {
      // A broken message function must not break the toast; keep the fallback title.
    }
    update(callerId, { type: 'error', title });
  }

  /**
   * Shows a loading toast that turns into success or error with the promise.
   * A synchronous throw from `p()` counts as a rejection. Returns the input
   * promise (or a rejected one for a synchronous throw); never adds an
   * unhandled rejection of its own.
   */
  function promise<T>(p: Promise<T> | (() => Promise<T>), m: PromiseMessages<T>): Promise<T> {
    const callerId = show('loading', m.loading);
    let running: Promise<T>;
    try {
      running = typeof p === 'function' ? p() : p;
    } catch (error) {
      running = Promise.reject(error);
    }
    running.then(
      (value) => {
        let title: string;
        try {
          title = message(m.success, value);
        } catch (error) {
          settleError(callerId, m, error);
          return;
        }
        update(callerId, { type: 'success', title });
      },
      (error: unknown) => settleError(callerId, m, error),
    );
    return running;
  }

  /** Registers a change listener; returns a function that removes it. */
  function subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }

  /** Returns the current immutable state snapshot. */
  function getState(): ToasterState {
    return state;
  }

  /** Builds a shortcut that shows a fixed type; returns the shortcut. */
  const shortcut = (type: ToastType) => (title: string, opts?: ToastOptions): string => show(type, title, opts);

  return {
    show,
    success: shortcut('success'),
    error: shortcut('error'),
    warning: shortcut('warning'),
    info: shortcut('info'),
    loading: shortcut('loading'),
    promise,
    update,
    act,
    dismiss,
    pause,
    resume,
    configure,
    subscribe,
    getState,
  };
}

/** A toast store as returned by `createToaster`. */
export type Toaster = ReturnType<typeof createToaster>;

/** The shared store used by the renderers. */
export const toast: Toaster = createToaster();
