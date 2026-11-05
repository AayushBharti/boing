import { bindToast } from './bind.ts';
import { CLOSE_ICON, ICONS } from './icons.ts';
import { toast } from './store.ts';
import { injectStyles } from './styles.ts';
import type { HeldMode, Position, Theme, ToastItem, ToastLabels } from './types.ts';

/** Options accepted by `mountToaster`. */
export interface MountOptions {
  /** Anchor of the viewport. */
  position?: Position;
  /** Color scheme. */
  theme?: Theme;
  /** Label overrides. */
  labels?: Partial<ToastLabels>;
  /** CSP nonce put on the injected style element. */
  nonce?: string;
  /** How new toasts treat a visible one. */
  held?: HeldMode;
}

/** SVG namespace used for icon elements. */
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Focus targets inside which Escape is left to the page. */
const ESCAPE_GUARDS =
  'dialog, [role=dialog], [aria-modal=true], [role=menu], [role=listbox], input, textarea, select, [contenteditable]';

/** DOM nodes kept for one rendered toast. */
interface View {
  id: string;
  slot: HTMLDivElement;
  pill: HTMLDivElement;
  icon: HTMLDivElement;
  body: HTMLDivElement;
  copy: HTMLDivElement;
  title: HTMLDivElement;
  timer: HTMLDivElement | null;
  timerDuration: number;
  progress: HTMLDivElement | null;
  desc: HTMLDivElement | null;
  secondary: HTMLButtonElement | null;
  action: HTMLButtonElement | null;
  close: HTMLButtonElement | null;
  iconKey: string;
  titleKey: string;
  unbind: (() => void) | null;
}

/** Creates an HTML element with a class name; returns it. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

/** Builds a stroked svg with explicit size and the given paths; returns it. */
function buildSvg(paths: readonly string[], size: number, className?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  if (className) {
    svg.setAttribute('class', className);
  }
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    if (className) {
      path.setAttribute('pathLength', '1');
    }
    svg.appendChild(path);
  }
  return svg;
}

/** Reports whether a toast shows the close button (stays, not loading, no secondary). */
export function isSticky(item: ToastItem): boolean {
  return item.duration === 0 && item.type !== 'loading' && !item.secondary;
}

/** Reports whether the element currently matches `:focus-visible` (false when unsupported). */
function isFocusVisible(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  try {
    return target.matches(':focus-visible');
  } catch {
    return false;
  }
}

/** Creates the empty element tree for a toast; returns its view. */
function createView(id: string): View {
  const slot = el('div', 'boing-slot');
  slot.tabIndex = -1;
  const pill = el('div', 'boing');
  const icon = el('div', 'boing-icon');
  const body = el('div', 'boing-body');
  const copy = el('div', 'boing-copy');
  const title = el('div', 'boing-title');
  copy.appendChild(title);
  body.appendChild(copy);
  pill.append(icon, body);
  slot.appendChild(pill);
  return {
    id,
    slot,
    pill,
    icon,
    body,
    copy,
    title,
    timer: null,
    timerDuration: -1,
    progress: null,
    desc: null,
    secondary: null,
    action: null,
    close: null,
    iconKey: '',
    titleKey: '',
    unbind: null,
  };
}

/** Rebuilds the icon area for the toast's type or image; returns nothing. */
function renderIcon(view: View, item: ToastItem): void {
  const key = `${item.type}\n${item.image ?? ''}`;
  if (key === view.iconKey) {
    return;
  }
  view.iconKey = key;
  view.icon.replaceChildren();
  if (item.image !== undefined) {
    const img = el('img', 'boing-media');
    img.src = item.image;
    img.alt = '';
    img.width = 28;
    img.height = 28;
    view.icon.appendChild(img);
    return;
  }
  const badge = el('div', 'boing-badge');
  badge.appendChild(buildSvg(ICONS[item.type], 22, 'boing-svg'));
  view.icon.appendChild(badge);
}

/** Rewrites the title line when its text, count or meta changes; returns nothing. */
function renderTitle(view: View, item: ToastItem): void {
  const key = `${item.title}\n${item.count}\n${item.meta ?? ''}`;
  if (key === view.titleKey) {
    return;
  }
  view.titleKey = key;
  const parts: Node[] = [document.createTextNode(item.title)];
  if (item.count > 1) {
    const count = el('span', 'boing-count');
    count.textContent = `×${item.count}`;
    parts.push(count);
  }
  if (item.meta) {
    const meta = el('span', 'boing-meta');
    meta.textContent = item.meta;
    parts.push(meta);
  }
  view.title.replaceChildren(...parts);
}

/** Adds, updates or removes the description line; returns nothing. */
function renderDescription(view: View, item: ToastItem): void {
  if (!item.description) {
    view.desc?.remove();
    view.desc = null;
    return;
  }
  if (!view.desc) {
    view.desc = el('div', 'boing-desc');
    view.copy.appendChild(view.desc);
  }
  if (view.desc.textContent !== item.description) {
    view.desc.textContent = item.description;
  }
}

/** Adds or restarts the countdown line, or removes it; returns nothing. */
function renderTimer(view: View, item: ToastItem): void {
  const wanted = (item.action !== undefined || item.secondary !== undefined) && item.duration > 0;
  if (!wanted) {
    view.timer?.remove();
    view.timer = null;
    view.timerDuration = -1;
    return;
  }
  if (view.timer && view.timerDuration === item.duration) {
    return;
  }
  view.timer?.remove();
  view.timer = el('div', 'boing-timer');
  view.timerDuration = item.duration;
  view.pill.prepend(view.timer);
}

/** Adds, updates or removes the progress bar; returns nothing. */
function renderProgress(view: View, item: ToastItem): void {
  if (item.progress === undefined) {
    view.progress?.remove();
    view.progress = null;
    return;
  }
  if (!view.progress) {
    view.progress = el('div', 'boing-progress');
    view.pill.insertBefore(view.progress, view.icon);
  }
  view.progress.style.setProperty('--pg', String(item.progress));
}

/** Makes a toast button with its click handler; returns it. */
function makeButton(className: string, onClick: () => void): HTMLButtonElement {
  const button = el('button', className);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

/** Updates the buttons (secondary, action, close) and keeps them in that order; returns nothing. */
function renderButtons(view: View, item: ToastItem, labels: ToastLabels): void {
  const id = item.id;
  const tabIndex = item.phase === 'open' ? 0 : -1;

  if (item.secondary) {
    view.secondary ??= makeButton('boing-action boing-secondary', () => toast.act(id, 'secondary'));
    view.secondary.textContent = item.secondary.label;
  } else {
    view.secondary?.remove();
    view.secondary = null;
  }

  if (item.action) {
    view.action ??= makeButton('boing-action', () => toast.act(id));
    view.action.textContent = item.action.label;
  } else {
    view.action?.remove();
    view.action = null;
  }

  if (isSticky(item)) {
    if (!view.close) {
      view.close = makeButton('boing-close', () => toast.dismiss(id));
      view.close.appendChild(buildSvg(CLOSE_ICON, 12));
    }
    view.close.setAttribute('aria-label', labels.dismiss);
  } else {
    view.close?.remove();
    view.close = null;
  }

  let previous: Element = view.copy;
  for (const button of [view.secondary, view.action, view.close]) {
    if (!button) {
      continue;
    }
    if (button.tabIndex !== tabIndex) {
      button.tabIndex = tabIndex;
    }
    if (button.previousElementSibling !== previous || button.parentElement !== view.body) {
      previous.after(button);
    }
    previous = button;
  }
}

/** Brings a toast's DOM in line with its item; returns nothing. */
function renderToast(view: View, item: ToastItem, index: number, labels: ToastLabels): void {
  view.slot.style.setProperty('--boing-i', String(index));
  const className = item.className ? `boing ${item.className}` : 'boing';
  if (view.pill.className !== className) {
    view.pill.className = className;
  }
  if (view.pill.dataset.phase !== item.phase) {
    view.pill.dataset.phase = item.phase;
  }
  if (view.pill.dataset.type !== item.type) {
    view.pill.dataset.type = item.type;
  }
  view.pill.style.setProperty('--boing-life', `${item.duration}ms`);
  renderTimer(view, item);
  renderProgress(view, item);
  renderIcon(view, item);
  renderTitle(view, item);
  renderDescription(view, item);
  renderButtons(view, item, labels);
}

/** Sets text on a node only when it differs; returns nothing. */
function setText(node: Element, text: string): void {
  if (node.textContent !== text) {
    node.textContent = text;
  }
}

/**
 * Handles the global toast shortcuts: Escape dismisses all toasts (unless
 * focus is in a dialog, menu or form field) and Alt+T moves focus into the
 * toasts. Returns nothing.
 */
export function onToastKey(e: KeyboardEvent): void {
  if (e.defaultPrevented || toast.getState().toasts.length === 0 || typeof document === 'undefined') {
    return;
  }
  if (e.key === 'Escape') {
    const active = document.activeElement;
    if (active?.closest(ESCAPE_GUARDS)) {
      return;
    }
    toast.dismiss();
    return;
  }
  if (e.altKey && e.code === 'KeyT') {
    const button = document.querySelector<HTMLElement>('.boing-viewport button:not([tabindex="-1"])');
    const slots = document.querySelectorAll<HTMLElement>('.boing-viewport .boing-slot');
    (button ?? slots[slots.length - 1])?.focus();
  }
}

/** Number of mounted renderers currently relying on the document key listener. */
let keyUsers = 0;

/**
 * Registers one renderer as needing the global toast shortcuts. The document
 * `keydown` listener is added for the first renderer and removed only when the
 * last one releases it. Returns a release function that is safe to call twice.
 */
export function holdToastKeys(): () => void {
  if (typeof document === 'undefined') {
    return () => undefined;
  }
  if (keyUsers === 0) {
    document.addEventListener('keydown', onToastKey);
  }
  keyUsers += 1;
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    keyUsers -= 1;
    if (keyUsers === 0) {
      document.removeEventListener('keydown', onToastKey);
    }
  };
}

/**
 * Renders the shared toast store into `document.body` without a framework.
 * Injects styles, applies the options to the store and keeps the DOM in sync.
 * Returns an unmount function (a no-op when there is no document).
 */
export function mountToaster(opts: MountOptions = {}): () => void {
  if (typeof document === 'undefined') {
    return () => undefined;
  }
  const { nonce, ...config } = opts;
  injectStyles(document, nonce === undefined ? {} : { nonce });
  toast.configure(config);

  const viewport = el('div', 'boing-viewport');
  viewport.setAttribute('role', 'region');
  const status = el('div', 'boing-sr');
  status.setAttribute('role', 'status');
  const alert = el('div', 'boing-sr');
  alert.setAttribute('role', 'alert');
  viewport.append(status, alert);
  document.body.appendChild(viewport);

  const views = new Map<string, View>();

  /** Syncs the viewport with the current store state; returns nothing. */
  const render = (): void => {
    const state = toast.getState();
    viewport.setAttribute('aria-label', state.labels.region);
    viewport.dataset.position = state.position;
    viewport.dataset.theme = state.theme;
    setText(status, state.status);
    setText(alert, state.alert);

    const total = state.toasts.length;
    const fresh: View[] = [];
    const live = new Set<string>();
    let previous: Element = alert;
    state.toasts.forEach((item, index) => {
      live.add(item.id);
      let view = views.get(item.id);
      if (!view) {
        view = createView(item.id);
        views.set(item.id, view);
        fresh.push(view);
      }
      renderToast(view, item, total - 1 - index, state.labels);
      if (view.slot.previousElementSibling !== previous || view.slot.parentElement !== viewport) {
        previous.after(view.slot);
      }
      previous = view.slot;
    });

    for (const [id, view] of views) {
      if (!live.has(id)) {
        view.unbind?.();
        view.slot.remove();
        views.delete(id);
      }
    }
    for (const view of fresh) {
      view.unbind = bindToast(view.slot, view.id);
    }
  };

  /** Pauses timers while the pointer is over the toasts; returns nothing. */
  const onEnter = (): void => toast.pause();
  /** Resumes timers when the pointer leaves; returns nothing. */
  const onLeave = (): void => toast.resume();
  /** Pauses timers when keyboard focus enters the toasts; returns nothing. */
  const onFocusIn = (e: FocusEvent): void => {
    if (isFocusVisible(e.target)) {
      toast.pause();
    }
  };
  /** Resumes timers when focus leaves a toast; returns nothing. */
  const onFocusOut = (): void => toast.resume();

  viewport.addEventListener('pointerenter', onEnter);
  viewport.addEventListener('pointerleave', onLeave);
  viewport.addEventListener('focusin', onFocusIn);
  viewport.addEventListener('focusout', onFocusOut);
  const releaseKeys = holdToastKeys();

  // Subscribe before the first render so this renderer always updates the
  // DOM before any toast binding reacts to the same change.
  const unsubscribe = toast.subscribe(render);
  render();

  return () => {
    unsubscribe();
    releaseKeys();
    for (const view of views.values()) {
      view.unbind?.();
    }
    views.clear();
    viewport.remove();
  };
}
