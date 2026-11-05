import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { bindToast } from '../src/core/bind.ts';
import { toast } from '../src/core/store.ts';
import { resetToast } from './helpers.ts';

/** Body width faked for measuring, since happy-dom does no layout. */
const BODY_WIDTH = 200;
/** Open width expected for the faked body: ceil((44 + 200) / 2) * 2. */
const FULL_WIDTH = 244;

let cleanup: (() => void) | null = null;

/**
 * Builds a minimal slot + pill + body + copy tree inside a viewport, with a
 * fake body width; returns the slot and pill.
 */
function buildToast(): { slot: HTMLElement; pill: HTMLElement } {
  const viewport = document.createElement('div');
  viewport.className = 'boing-viewport';
  viewport.dataset.position = 'top-center';
  const slot = document.createElement('div');
  slot.className = 'boing-slot';
  const pill = document.createElement('div');
  pill.className = 'boing';
  const body = document.createElement('div');
  body.className = 'boing-body';
  Object.defineProperty(body, 'offsetWidth', { value: BODY_WIDTH });
  const copy = document.createElement('div');
  copy.className = 'boing-copy';
  copy.textContent = 'hello';
  body.appendChild(copy);
  pill.appendChild(body);
  slot.appendChild(pill);
  viewport.appendChild(slot);
  document.body.appendChild(viewport);
  return { slot, pill };
}

/** Makes `matchMedia` report the given reduced-motion preference; returns nothing. */
function setReducedMotion(reduce: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

beforeAll(() => {
  vi.useFakeTimers();
});

afterAll(() => {
  vi.useRealTimers();
});

afterEach(() => {
  cleanup?.();
  cleanup = null;
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  resetToast();
});

describe('bindToast', () => {
  it('under reduced motion the pill opens to its full width without the frame loop', () => {
    setReducedMotion(true);
    const id = toast.success('hello');
    const { slot, pill } = buildToast();
    cleanup = bindToast(slot, id);
    expect(pill.style.opacity).toBe('1');
    expect(pill.style.getPropertyValue('translate')).toBe('none');
    vi.advanceTimersByTime(450);
    expect(toast.getState().toasts[0]?.phase).toBe('open');
    expect(pill.style.width).toBe(`${FULL_WIDTH}px`);
    expect(pill.hasAttribute('data-settled')).toBe(true);
  });

  it('with motion on, the width springs open over several frames', () => {
    setReducedMotion(false);
    const id = toast.success('hello');
    const { slot, pill } = buildToast();
    cleanup = bindToast(slot, id);
    vi.advanceTimersByTime(450);
    expect(pill.style.width).not.toBe(`${FULL_WIDTH}px`);
    vi.advanceTimersByTime(1500);
    expect(pill.style.width).toBe(`${FULL_WIDTH}px`);
    expect(pill.style.getPropertyValue('scale')).toBe('none');
  });

  it('a toast already open at bind time starts at full size', () => {
    setReducedMotion(false);
    const id = toast.success('hello');
    vi.advanceTimersByTime(450);
    const { slot, pill } = buildToast();
    cleanup = bindToast(slot, id);
    expect(pill.style.width).toBe(`${FULL_WIDTH}px`);
  });

  it('marks the pill ready after 900 ms', () => {
    const id = toast.success('hello');
    const { slot, pill } = buildToast();
    cleanup = bindToast(slot, id);
    vi.advanceTimersByTime(899);
    expect(pill.hasAttribute('data-ready')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(pill.hasAttribute('data-ready')).toBe(true);
  });

  it('a slot without a pill element binds without throwing', () => {
    const slot = document.createElement('div');
    expect(() => bindToast(slot, 'nothing')()).not.toThrow();
  });

  it('a hard upward fling dismisses the toast immediately', () => {
    const id = toast.success('hello');
    const { slot } = buildToast();
    cleanup = bindToast(slot, id);
    const pointer = (type: string, clientY: number) =>
      new PointerEvent(type, { button: 0, clientX: 0, clientY, pointerId: 1, bubbles: true });
    slot.dispatchEvent(pointer('pointerdown', 100));
    expect(slot.hasAttribute('data-dragging')).toBe(true);
    slot.dispatchEvent(pointer('pointermove', 40));
    expect(slot.style.getPropertyValue('--dy')).toBe('-60px');
    slot.dispatchEvent(pointer('pointerup', 40));
    expect(slot.hasAttribute('data-flung')).toBe(true);
    expect(toast.getState().toasts[0]?.phase).toBe('exit');
  });

  it('a short drag springs back', () => {
    const id = toast.success('hello');
    const { slot } = buildToast();
    cleanup = bindToast(slot, id);
    vi.advanceTimersByTime(1000);
    const pointer = (type: string, clientX: number) =>
      new PointerEvent(type, { button: 0, clientX, clientY: 0, pointerId: 1, bubbles: true });
    slot.dispatchEvent(pointer('pointerdown', 0));
    slot.dispatchEvent(pointer('pointermove', 5));
    slot.dispatchEvent(pointer('pointerup', 5));
    expect(slot.style.getPropertyValue('--dx')).toBe('');
    expect(toast.getState().toasts[0]?.phase).toBe('open');
  });
});

describe('measuring after text shrinks (A5)', () => {
  it('a body left marked wrapped is measured without the mark and loses it', () => {
    setReducedMotion(true);
    const id = toast.success('short now', { action: { label: 'Undo', onClick: () => undefined } });
    const { slot, pill } = buildToast();
    const body = pill.querySelector<HTMLElement>('.boing-body');
    const copy = pill.querySelector<HTMLElement>('.boing-copy');
    if (!body || !copy) {
      throw new Error('toast tree is incomplete');
    }
    Object.defineProperty(copy, 'offsetTop', { value: 0 });
    Object.defineProperty(copy, 'offsetHeight', { value: 20 });
    const button = document.createElement('button');
    button.className = 'boing-action';
    // Fake layout: the button drops below the copy only while the body is marked wrapped.
    Object.defineProperty(button, 'offsetTop', { get: () => (body.hasAttribute('data-wrapped') ? 24 : 0) });
    body.appendChild(button);
    body.setAttribute('data-wrapped', '');
    cleanup = bindToast(slot, id);
    expect(body.hasAttribute('data-wrapped')).toBe(false);
  });
});
