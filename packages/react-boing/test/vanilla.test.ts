import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { toast } from '../src/core/store.ts';
import { mountToaster, onToastKey } from '../src/core/vanilla.ts';
import { all, one, resetToast } from './helpers.ts';

let unmount: (() => void) | null = null;

/** Mounts the vanilla toaster with options and remembers it for cleanup; returns nothing. */
function mount(opts?: Parameters<typeof mountToaster>[0]): void {
  unmount = mountToaster(opts);
}

beforeAll(() => {
  vi.useFakeTimers();
});

afterAll(() => {
  vi.useRealTimers();
});

afterEach(() => {
  unmount?.();
  unmount = null;
  resetToast();
});

describe('mountToaster markup', () => {
  it('renders a named region with one status and one alert live region', () => {
    mount();
    const viewport = one('.boing-viewport');
    expect(viewport.getAttribute('role')).toBe('region');
    expect(viewport.getAttribute('aria-label')).toBe('Notifications');
    expect(viewport.querySelectorAll('[role=status]')).toHaveLength(1);
    expect(viewport.querySelectorAll('[role=alert]')).toHaveLength(1);
  });

  it('passes position and theme to the store and the viewport', () => {
    mount({ position: 'bottom-left', theme: 'dark' });
    expect(toast.getState().position).toBe('bottom-left');
    expect(toast.getState().theme).toBe('dark');
    const viewport = one('.boing-viewport');
    expect(viewport.dataset.position).toBe('bottom-left');
    expect(viewport.dataset.theme).toBe('dark');
  });

  it('labels rename the region and the close button', () => {
    mount({ labels: { region: 'Avisos', dismiss: 'Cerrar' } });
    toast.error('broken');
    expect(one('.boing-viewport').getAttribute('aria-label')).toBe('Avisos');
    expect(one('.boing-close').getAttribute('aria-label')).toBe('Cerrar');
  });

  it('writes announcements into the live regions', () => {
    mount();
    toast.success('Saved', { description: 'All good' });
    expect(one('[role=status]').textContent?.trim()).toBe('Saved. All good');
    toast.dismiss(undefined, { immediate: true });
    vi.advanceTimersByTime(300);
    toast.error('Failed');
    expect(one('[role=alert]').textContent?.trim()).toBe('Failed');
  });

  it('the close button of a sticky toast dismisses it', () => {
    mount();
    const id = toast.error('Failed');
    vi.advanceTimersByTime(450);
    one('.boing-close').click();
    expect(toast.getState().toasts.find((t) => t.id === id)?.phase).toBe('closing');
    vi.advanceTimersByTime(340 + 220);
    expect(all('.boing-slot')).toHaveLength(0);
  });

  it('svgs carry explicit sizes', () => {
    mount();
    toast.error('Failed');
    const icon = one('.boing-svg');
    expect(icon.getAttribute('width')).toBe('22');
    expect(icon.getAttribute('height')).toBe('22');
    const close = one('.boing-close svg');
    expect(close.getAttribute('width')).toBe('12');
    expect(close.getAttribute('height')).toBe('12');
    expect(icon.querySelectorAll('path')[0]?.getAttribute('pathLength')).toBe('1');
  });

  it('puts the nonce on the injected style element', () => {
    mount({ nonce: 'abc123' });
    expect(one('style[data-toast]').getAttribute('nonce')).toBe('abc123');
  });

  it('mounts while a toast is already showing', () => {
    toast.info('early');
    expect(() => mount()).not.toThrow();
    expect(all('.boing-slot')).toHaveLength(1);
    expect(one('.boing-title').textContent).toBe('early');
  });

  it('adds a per-toast className to the pill', () => {
    mount();
    toast.info('styled', { className: 'fancy' });
    expect(one('.boing').classList.contains('fancy')).toBe(true);
  });

  it('shows the repeat count as ×2', () => {
    mount();
    toast.info('again');
    toast.info('again');
    expect(one('.boing-count').textContent).toBe('×2');
    expect(one('.boing-title').textContent).toBe('again×2');
  });
});

describe('mountToaster behavior', () => {
  it('held list mode shows a held toast and a quick one in separate slots', () => {
    mount({ held: 'list' });
    toast.error('held');
    toast.success('quick');
    expect(all('.boing-slot')).toHaveLength(2);
  });

  it('morphing a sticky toast into one with an action keeps close last', () => {
    mount();
    const id = toast.error('Failed');
    toast.update(id, { action: { label: 'Retry', onClick: () => undefined }, duration: 0 });
    const buttons = all('.boing-body button').map((b) => b.className);
    expect(buttons).toEqual(['boing-action', 'boing-close']);
  });

  it('renders secondary before action, also after morphing from a sticky toast', () => {
    mount();
    const id = toast.error('Failed');
    toast.update(id, {
      action: { label: 'Retry', onClick: () => undefined },
      secondary: { label: 'Later', onClick: () => undefined },
    });
    const labels = all('.boing-body button').map((b) => b.textContent);
    expect(labels).toEqual(['Later', 'Retry']);
    expect(all('.boing-close')).toHaveLength(0);
  });

  it('buttons are focusable only while open and call act', () => {
    mount();
    const onClick = vi.fn();
    toast.info('Undo?', { action: { label: 'Undo', onClick } });
    expect(one('.boing-action').getAttribute('tabindex')).toBe('-1');
    vi.advanceTimersByTime(450);
    expect(one('.boing-action').getAttribute('tabindex')).toBe('0');
    one('.boing-action').click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('shows a countdown line only for timed toasts with a button', () => {
    mount();
    toast.info('Undo?', { action: { label: 'Undo', onClick: () => undefined }, duration: 4000 });
    expect(all('.boing-timer')).toHaveLength(1);
    expect(one('.boing').style.getPropertyValue('--boing-life')).toBe('4000ms');
  });

  it('unmount removes the viewport', () => {
    mount();
    toast.info('bye');
    unmount?.();
    unmount = null;
    expect(all('.boing-viewport')).toHaveLength(0);
  });
});

describe('onToastKey', () => {
  it('Escape dismisses every toast', () => {
    mount();
    toast.info('a');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(toast.getState().toasts[0]?.phase).toBe('closing');
  });

  it('Escape inside an input is ignored', () => {
    mount();
    toast.info('a');
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    onToastKey(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(toast.getState().toasts[0]?.phase).toBe('enter');
    input.remove();
  });

  it('Escape still works after one of two toasters unmounts (A7)', () => {
    mount();
    const other = mountToaster();
    other();
    toast.info('a');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(toast.getState().toasts[0]?.phase).toBe('closing');
  });

  it('Alt+T focuses the first enabled toast button', () => {
    mount();
    toast.error('Failed');
    vi.advanceTimersByTime(450);
    onToastKey(new KeyboardEvent('keydown', { key: 't', code: 'KeyT', altKey: true }));
    expect(document.activeElement).toBe(one('.boing-close'));
  });
});
