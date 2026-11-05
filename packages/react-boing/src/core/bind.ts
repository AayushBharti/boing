import { addFrameTask, createSpring, type FrameTask, removeFrameTask, retuneSpring, snapSpring, stepSpring } from './motion.ts';
import { type Toaster, toast } from './store.ts';
import { getSpringSettings, getSprings } from './styles.ts';
import type { ToastItem } from './types.ts';

/** Spring used for the sideways head shake. */
const SHAKE_SPRING = { stiffness: 520, damping: 13 };
/** Spring used while the pill folds back to a dot. */
const CLOSE_SPRING = { stiffness: 380, damping: 36 };
/** Easing shared by the text roll animations. */
const ROLL_EASING = 'cubic-bezier(.2,.8,.2,1)';
/** Minimum gap between two text rolls (ms). */
const ROLL_GAP = 450;
/** Period of one spinner turn (ms). */
const SPIN_PERIOD = 800;
/** Delay before the pill is marked `data-ready` (ms). */
const READY_DELAY = 900;
/** Delay between opening and the type reaction (ms). */
const REACTION_DELAY = 200;
/** Ancestors that block dragging when the pointer starts on them. */
const NO_DRAG = 'button';

/** Returns `value` limited to the 0…1 range. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Returns `value` limited to `min`…`max`. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Reads a numeric custom property from computed style; returns `fallback` when missing or invalid. */
function readNumber(el: Element, name: string, fallback: number): number {
  if (typeof getComputedStyle !== 'function') {
    return fallback;
  }
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  const value = Number.parseFloat(raw);
  return raw !== '' && Number.isFinite(value) ? value : fallback;
}

/** Reports whether the user asked for reduced motion. */
function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Runs the Web Animations API when available; returns the animation or null. */
function animate(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | null {
  return typeof el.animate === 'function' ? el.animate(frames, options) : null;
}

/** Sets or removes a boolean attribute; returns nothing. */
function toggleAttr(el: Element, name: string, on: boolean): void {
  if (on) {
    if (!el.hasAttribute(name)) {
      el.setAttribute(name, '');
    }
  } else if (el.hasAttribute(name)) {
    el.removeAttribute(name);
  }
}

// ---------------------------------------------------------------------------
// Stack layout (shared across all bound toasts)
// ---------------------------------------------------------------------------

/** Viewports waiting for the next layout pass. */
const dirtyViewports = new Set<Element>();
/** Whether a layout pass is already requested. */
let layoutQueued = false;

/** Returns the phase a slot's pill shows in its `data-phase` attribute. */
function slotPhase(slot: Element): string {
  return slot.firstElementChild?.getAttribute('data-phase') ?? '';
}

/** Returns the stacking index of a slot (0 = newest). */
function slotIndex(slot: HTMLElement): number {
  const value = Number.parseFloat(slot.style.getPropertyValue('--boing-i'));
  return Number.isFinite(value) ? value : 0;
}

/** Flags a freshly placed slot so it appears without gliding, for two frames; returns nothing. */
function markNew(slot: HTMLElement): void {
  slot.setAttribute('data-new', '');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => slot.removeAttribute('data-new'));
  });
}

/** Places every slot of a viewport below the newer ones; returns nothing. */
function layoutViewport(viewport: Element): void {
  const gap = readNumber(viewport, '--boing-gap', 8);
  const slots = [...viewport.children]
    .filter((el): el is HTMLElement => el instanceof HTMLElement && el.classList.contains('boing-slot'))
    .sort((a, b) => slotIndex(a) - slotIndex(b));
  const visible = slots.filter((slot) => {
    const phase = slotPhase(slot);
    return phase === 'enter' || phase === 'open';
  });
  toggleAttr(viewport, 'data-list', visible.length > 1);

  let acc = 0;
  for (const slot of slots) {
    const value = `${acc}px`;
    const previous = slot.style.getPropertyValue('--boing-ey');
    if (previous !== value) {
      if (previous === '') {
        markNew(slot);
      }
      slot.style.setProperty('--boing-ey', value);
    }
    const phase = slotPhase(slot);
    if (phase !== 'closing' && phase !== 'exit') {
      acc += slot.offsetHeight + gap;
    }
  }
}

/** Runs the queued layout pass for every dirty viewport; returns nothing. */
function runLayout(): void {
  layoutQueued = false;
  const viewports = [...dirtyViewports];
  dirtyViewports.clear();
  for (const viewport of viewports) {
    if (viewport.isConnected) {
      layoutViewport(viewport);
    }
  }
}

/** Queues one layout pass for the slot's viewport on the next frame; returns nothing. */
function scheduleLayout(slot: Element): void {
  const viewport = slot.closest('.boing-viewport');
  if (!viewport || typeof requestAnimationFrame !== 'function') {
    return;
  }
  dirtyViewports.add(viewport);
  if (!layoutQueued) {
    layoutQueued = true;
    requestAnimationFrame(runLayout);
  }
}

// ---------------------------------------------------------------------------
// Drag to dismiss
// ---------------------------------------------------------------------------

/** Pointer position and time at the start of a drag. */
interface DragStart {
  x: number;
  y: number;
  time: number;
  pointerId: number;
}

/** Binds drag-to-dismiss on a slot; returns a function that removes the listeners. */
function bindDrag(slot: HTMLElement, id: string, store: Toaster): () => void {
  let start: DragStart | null = null;

  /** Reports whether the toasts hang from the top edge. */
  const fromTop = (): boolean =>
    (slot.closest('.boing-viewport')?.getAttribute('data-position') ?? 'top-center').startsWith('top');

  /** Returns the drag offset with resistance applied away from the edge. */
  const offset = (e: PointerEvent, from: DragStart): { dx: number; dy: number; rawDy: number } => {
    const dx = e.clientX - from.x;
    const rawDy = e.clientY - from.y;
    const away = fromTop() ? rawDy > 0 : rawDy < 0;
    return { dx, dy: away ? rawDy * 0.2 : rawDy, rawDy };
  };

  /** Starts tracking a primary-button press that is not on a button; returns nothing. */
  const onDown = (e: PointerEvent): void => {
    const target = e.target;
    if (e.button !== 0 || (target instanceof Element && target.closest(NO_DRAG))) {
      return;
    }
    start = { x: e.clientX, y: e.clientY, time: Date.now(), pointerId: e.pointerId };
    try {
      slot.setPointerCapture(e.pointerId);
    } catch {
      // Capture fails for synthetic or already released pointers; dragging still works.
    }
    slot.setAttribute('data-dragging', '');
  };

  /** Follows the pointer with the slot; returns nothing. */
  const onMove = (e: PointerEvent): void => {
    if (!start) {
      return;
    }
    const { dx, dy } = offset(e, start);
    slot.style.setProperty('--dx', `${dx}px`);
    slot.style.setProperty('--dy', `${dy}px`);
  };

  /** Ends the drag: throws the toast away or lets it spring back; returns nothing. */
  const onUp = (e: PointerEvent): void => {
    if (!start) {
      return;
    }
    const from = start;
    start = null;
    slot.removeAttribute('data-dragging');
    const { dx, dy, rawDy } = offset(e, from);
    const dyEdge = fromTop() ? -dy : dy;
    const speed = Math.hypot(dx, dyEdge) / Math.max(1, Date.now() - from.time);
    const thrown = dyEdge > 40 || Math.abs(dx) > 80 || (speed > 0.5 && (dyEdge > 15 || Math.abs(dx) > 15));
    if (!thrown) {
      slot.style.removeProperty('--dx');
      slot.style.removeProperty('--dy');
      return;
    }
    const length = Math.hypot(dx, rawDy) || 1;
    const distance = Math.max(160, speed * 320);
    slot.setAttribute('data-flung', '');
    slot.style.setProperty('--dx', `${(dx / length) * distance}px`);
    slot.style.setProperty('--dy', `${(rawDy / length) * distance}px`);
    store.dismiss(id, { immediate: true });
  };

  slot.addEventListener('pointerdown', onDown);
  slot.addEventListener('pointermove', onMove);
  slot.addEventListener('pointerup', onUp);
  slot.addEventListener('pointercancel', onUp);
  return () => {
    slot.removeEventListener('pointerdown', onDown);
    slot.removeEventListener('pointermove', onMove);
    slot.removeEventListener('pointerup', onUp);
    slot.removeEventListener('pointercancel', onUp);
  };
}

// ---------------------------------------------------------------------------
// Pill motion
// ---------------------------------------------------------------------------

/** Open-size measurements of the pill. */
interface Measure {
  fullW: number;
  fullH: number;
  copyEnd: number;
  actionW: number;
}

/**
 * Starts a toast's motion, text roll, icon animations, stack layout and
 * drag handling. `slot` is a `.boing-slot` whose first child is the pill.
 * Returns a cleanup function that stops all of them.
 */
export function bindToast(slot: HTMLElement, id: string, store: Toaster = toast): () => void {
  const unbindDrag = bindDrag(slot, id, store);
  const pill = slot.firstElementChild;
  if (typeof HTMLElement === 'undefined' || !(pill instanceof HTMLElement)) {
    return unbindDrag;
  }
  const unbindMotion = bindMotion(slot, pill, id, store);
  return () => {
    unbindDrag();
    unbindMotion();
  };
}

/** Returns the store item with `id`, or undefined. */
function findItem(store: Toaster, id: string): ToastItem | undefined {
  return store.getState().toasts.find((t) => t.id === id);
}

/** Drives the pill's springs, text roll, icons and layout; returns a cleanup function. */
function bindMotion(slot: HTMLElement, pill: HTMLElement, id: string, store: Toaster): () => void {
  const size = readNumber(pill, '--boing-size', 44);
  const dir = readNumber(pill, '--boing-dir', -1);
  const pad = readNumber(pill, '--boing-pad', 16);
  const enterScale = readNumber(pill, '--boing-enter-scale', 0.5);
  const stretchOn = readNumber(pill, '--boing-stretch', 1);
  const y0 = dir * (size + pad + 24);
  const springs = getSpringSettings();

  const w = createSpring(size, springs.morph);
  const h = createSpring(size, springs.morph);
  const y = createSpring(y0, springs.enter);
  y.target = 0;
  const x = createSpring(0, SHAKE_SPRING);
  const all = [w, h, y, x];

  const timers = new Set<ReturnType<typeof setTimeout>>();
  let measure: Measure = { fullW: size, fullH: size, copyEnd: size, actionW: 0 };
  let last: ToastItem | undefined = findItem(store, id);
  let phase = last?.phase ?? 'enter';

  /** Schedules a cancellable timeout; returns nothing. */
  const later = (fn: () => void, ms: number): void => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      fn();
    }, ms);
    timers.add(timer);
  };

  /** Writes the springs' current state into the pill's inline styles; returns nothing. */
  const paint = (moving: boolean): void => {
    const radius = readNumber(pill, '--boing-radius', 24);
    const { copyEnd, actionW } = measure;
    const tp = clamp01((w.value - size) / Math.max(1, copyEnd - size));
    const ap = actionW > 2 ? clamp01((w.value - copyEnd) / actionW) : clamp01((tp - 0.45) / 0.55);
    const e = y0 === 0 ? 1 : (y.value - y0) / -y0;
    const stretch = clamp(Math.abs(y.velocity) / 6000, 0, 0.18) * stretchOn;
    const squash = clamp(Math.abs(w.velocity) / 20000, 0, 0.05);
    const k = enterScale + (1 - enterScale) * e;
    const style = pill.style;
    style.width = `${w.value}px`;
    style.height = `${h.value}px`;
    style.setProperty('--r', `${Math.min(h.value / 2, radius)}px`);
    if (!moving && phase !== 'exit') {
      style.setProperty('translate', 'none');
      style.setProperty('scale', 'none');
    } else {
      style.setProperty('translate', `${x.value}px ${y.value}px`);
      const sx = k * (1 - 0.7 * stretch) * (1 + 0.5 * squash);
      const sy = k * (1 + stretch) * (1 - squash);
      style.setProperty('scale', `${sx} ${sy}`);
    }
    style.opacity = String(clamp01(e * 2));
    style.setProperty('--tp', tp.toFixed(3));
    style.setProperty('--ap', ap.toFixed(3));
    toggleAttr(pill, 'data-settled', tp >= 1);
  };

  /** Steps every spring for one frame and paints; returns `false` once all rest. */
  const frame: FrameTask = (dt) => {
    let moving = false;
    for (const spring of all) {
      moving = stepSpring(spring, dt) || moving;
    }
    paint(moving);
    return moving;
  };

  /** Starts the frame loop, or snaps everything at once under reduced motion; returns nothing. */
  const kick = (): void => {
    if (prefersReducedMotion()) {
      removeFrameTask(frame);
      for (const spring of all) {
        snapSpring(spring);
      }
      paint(false);
      return;
    }
    addFrameTask(frame);
  };

  /** Measures the open size from the body and copy; returns nothing. */
  const remeasure = (): void => {
    const body = pill.querySelector<HTMLElement>('.boing-body');
    const copy = body?.querySelector<HTMLElement>('.boing-copy:not(.boing-ghost)');
    if (!body || !copy) {
      return;
    }
    // Measure the natural layout: a stale mark would keep the buttons on their
    // own row even after the text got shorter.
    body.removeAttribute('data-wrapped');
    const copyBottom = copy.offsetTop + copy.offsetHeight;
    const buttons = [...body.querySelectorAll<HTMLElement>('.boing-action, .boing-close')];
    toggleAttr(body, 'data-wrapped', buttons.some((b) => b.offsetTop >= copyBottom));
    const button = buttons[0];
    const fullW = Math.ceil((size + body.offsetWidth) / 2) * 2;
    const fullH = Math.max(size, body.offsetHeight);
    const beside = button !== undefined && button.offsetTop < copyBottom;
    const copyEnd = beside ? size + copy.offsetWidth + 6 : fullW;
    measure = { fullW, fullH, copyEnd, actionW: fullW - copyEnd };
    if (findItem(store, id)?.phase === 'open') {
      w.target = fullW;
      h.target = fullH;
      kick();
    }
  };

  /** Plays the per-type gesture (error shake, warning hop); returns nothing. */
  const typeReaction = (): void => {
    const type = findItem(store, id)?.type;
    if (prefersReducedMotion()) {
      return;
    }
    if (type === 'error') {
      x.velocity = 380;
    } else if (type === 'warning') {
      y.velocity = -dir * 200;
    } else {
      return;
    }
    kick();
  };

  /** Reacts to phase, type and count changes from the store; returns nothing. */
  const onStore = (): void => {
    const item = findItem(store, id);
    scheduleLayout(slot);
    if (!item || item === last) {
      return;
    }
    const prev = last;
    last = item;
    phase = item.phase;
    if (prev && prev.phase !== item.phase) {
      if (item.phase === 'open') {
        retuneSpring(w, springs.morph);
        retuneSpring(h, springs.morph);
        w.target = measure.fullW;
        h.target = measure.fullH;
        w.velocity = -260;
        later(typeReaction, REACTION_DELAY);
      } else if (item.phase === 'closing') {
        retuneSpring(w, CLOSE_SPRING);
        retuneSpring(h, CLOSE_SPRING);
        w.velocity = 320;
        w.target = size;
        h.target = size;
      } else {
        retuneSpring(w, springs.morph);
        retuneSpring(h, springs.morph);
      }
      kick();
      return;
    }
    if (prev && item.phase === 'open' && prev.type !== item.type) {
      typeReaction();
    }
    if (prev && item.phase === 'open' && item.count > prev.count) {
      y.velocity = -dir * 240;
      kick();
    }
  };

  const unsubscribe = store.subscribe(onStore);
  const stopText = watchText(pill, () => findItem(store, id));
  const stopIcon = watchIcon(pill);

  let resizer: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    resizer = new ResizeObserver(() => {
      remeasure();
      scheduleLayout(slot);
    });
    const body = pill.querySelector('.boing-body');
    if (body) {
      resizer.observe(body);
    }
    resizer.observe(slot);
  }

  remeasure();
  if (phase === 'open') {
    w.value = w.target = measure.fullW;
    h.value = h.target = measure.fullH;
  }
  paint(true);
  kick();
  scheduleLayout(slot);
  later(() => pill.setAttribute('data-ready', ''), READY_DELAY);

  return () => {
    unsubscribe();
    removeFrameTask(frame);
    resizer?.disconnect();
    for (const timer of timers) {
      clearTimeout(timer);
    }
    timers.clear();
    stopText();
    stopIcon();
  };
}

// ---------------------------------------------------------------------------
// Text roll
// ---------------------------------------------------------------------------

/** Returns the title's own text, without the count and meta spans. */
function titleText(copy: Element): string {
  const title = copy.querySelector('.boing-title');
  if (!title) {
    return '';
  }
  let text = '';
  for (const node of title.childNodes) {
    if (node.nodeType === 3) {
      text += node.textContent ?? '';
    }
  }
  return text;
}

/**
 * Watches `.boing-copy` and rolls the old text out while the new text rolls
 * in when the title changes on an open toast. Returns a cleanup function.
 */
function watchText(pill: HTMLElement, current: () => ToastItem | undefined): () => void {
  const body = pill.querySelector<HTMLElement>('.boing-body');
  const copy = body?.querySelector<HTMLElement>('.boing-copy');
  if (!body || !copy || typeof MutationObserver !== 'function') {
    return () => undefined;
  }
  let html = copy.innerHTML;
  let title = titleText(copy);
  let width = copy.offsetWidth;
  let seen = current();
  let lastRoll = Number.NEGATIVE_INFINITY;
  let ghost: HTMLElement | null = null;

  /** Removes the current ghost, if any; returns nothing. */
  const dropGhost = (): void => {
    ghost?.remove();
    ghost = null;
  };

  /** Animates the previous text out and the new text in; returns nothing. */
  const roll = (previousHtml: string, previousWidth: number): void => {
    dropGhost();
    const el = document.createElement('div');
    el.className = 'boing-copy boing-ghost';
    el.setAttribute('aria-hidden', 'true');
    el.style.width = `${previousWidth}px`;
    el.innerHTML = previousHtml;
    body.appendChild(el);
    ghost = el;
    const out = animate(
      el,
      [
        { opacity: 1, transform: 'none', filter: 'blur(0px)' },
        { opacity: 0, transform: 'translateY(-12px)', filter: 'blur(4px)' },
      ],
      { duration: 280, easing: ROLL_EASING, fill: 'forwards' },
    );
    if (out) {
      out.onfinish = () => {
        if (ghost === el) {
          dropGhost();
        }
      };
    } else {
      dropGhost();
    }
    animate(
      copy,
      [
        { opacity: 0, transform: 'translateY(12px)', filter: 'blur(4px)' },
        { opacity: 1, transform: 'none', filter: 'blur(0px)' },
      ],
      { duration: 380, easing: ROLL_EASING },
    );
  };

  /** Decides whether a copy change rolls or swaps in place; returns nothing. */
  const onChange = (): void => {
    const nextHtml = copy.innerHTML;
    if (nextHtml === html) {
      return;
    }
    const item = current();
    const nextTitle = titleText(copy);
    const progressTick =
      seen?.progress !== undefined && item?.progress !== undefined && seen.type === item.type;
    const now = Date.now();
    const rolls =
      nextTitle !== title &&
      !progressTick &&
      item?.phase === 'open' &&
      !prefersReducedMotion() &&
      now - lastRoll > ROLL_GAP;
    if (rolls) {
      lastRoll = now;
      roll(html, width);
    }
    html = nextHtml;
    title = nextTitle;
    width = copy.offsetWidth;
    seen = item;
  };

  const observer = new MutationObserver(onChange);
  observer.observe(copy, { childList: true, characterData: true, subtree: true });
  return () => {
    observer.disconnect();
    dropGhost();
  };
}

// ---------------------------------------------------------------------------
// Icon animations
// ---------------------------------------------------------------------------

/**
 * Keeps the icon animations in step with the pill's `data-type` and its svg:
 * spinner while loading, an easing turn when leaving loading and a small pop
 * on other type changes. Returns a cleanup function.
 */
function watchIcon(pill: HTMLElement): () => void {
  let type: string | null = null;
  let svg: Element | null = null;
  let spin: Animation | null = null;
  let spinSvg: Element | null = null;

  /** Stops the spinner; returns the angle (deg) it had reached. */
  const stopSpin = (): number => {
    if (!spin) {
      return 0;
    }
    const time = Number(spin.currentTime ?? 0);
    spin.cancel();
    spin = null;
    spinSvg = null;
    return ((time % SPIN_PERIOD) / SPIN_PERIOD) * 360;
  };

  /** Starts the endless spinner on `target`; returns nothing. */
  const startSpin = (target: Element): void => {
    spin = animate(target, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
      duration: SPIN_PERIOD,
      iterations: Number.POSITIVE_INFINITY,
    });
    spinSvg = spin ? target : null;
  };

  /** Compares the current type and svg with the last seen ones and animates; returns nothing. */
  const sync = (): void => {
    const nextType = pill.getAttribute('data-type');
    const nextSvg = pill.querySelector('.boing-svg');
    if (nextType === type && nextSvg === svg) {
      return;
    }
    const previousType = type;
    type = nextType;
    svg = nextSvg;
    const reduced = prefersReducedMotion();
    let angle: number | null = null;
    if (spin && (nextType !== 'loading' || spinSvg !== nextSvg)) {
      angle = stopSpin();
    }
    if (!nextSvg || reduced) {
      return;
    }
    if (nextType === 'loading') {
      if (!spin) {
        startSpin(nextSvg);
      }
    } else if (previousType === 'loading') {
      animate(nextSvg, [{ transform: `rotate(${angle ?? 0}deg)` }, { transform: 'rotate(360deg)' }], {
        duration: 650,
        easing: 'cubic-bezier(.2,.7,.2,1)',
      });
      return;
    }
    if (previousType !== null && previousType !== 'loading' && previousType !== nextType) {
      const { easing, duration } = getSprings().stack;
      animate(
        nextSvg,
        [
          { scale: '0.6', opacity: 0.3 },
          { scale: '1', opacity: 1 },
        ],
        { duration, easing },
      );
    }
  };

  sync();
  if (typeof MutationObserver !== 'function') {
    return () => {
      stopSpin();
    };
  }
  const observer = new MutationObserver(sync);
  observer.observe(pill, { attributes: true, attributeFilter: ['data-type'], childList: true, subtree: true });
  return () => {
    observer.disconnect();
    stopSpin();
  };
}
