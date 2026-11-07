import { act, cleanup, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { toast } from '../src/core/store.ts';
import { mountToaster } from '../src/core/vanilla.ts';
import { Toaster } from '../src/react/Toaster.tsx';
import { all, one, resetToast } from './helpers.ts';

/** Runs a store action inside React's act so renders flush; returns nothing. */
function run(fn: () => unknown): void {
  act(() => {
    fn();
  });
}

beforeAll(() => {
  vi.useFakeTimers();
});

afterAll(() => {
  vi.useRealTimers();
});

afterEach(() => {
  cleanup();
  run(resetToast);
});

describe('<Toaster> markup', () => {
  it('renders a named region with one status and one alert live region', () => {
    render(<Toaster />);
    const viewport = one('.boing-viewport');
    expect(viewport.getAttribute('role')).toBe('region');
    expect(viewport.getAttribute('aria-label')).toBe('Notifications');
    expect(viewport.querySelectorAll('[role=status]')).toHaveLength(1);
    expect(viewport.querySelectorAll('[role=alert]')).toHaveLength(1);
  });

  it('passes position and theme to the store and the viewport', () => {
    render(<Toaster position="bottom-right" theme="light" />);
    expect(toast.getState().position).toBe('bottom-right');
    expect(toast.getState().theme).toBe('light');
    const viewport = one('.boing-viewport');
    expect(viewport.dataset.position).toBe('bottom-right');
    expect(viewport.dataset.theme).toBe('light');
  });

  it('labels rename the region and the close button', () => {
    render(<Toaster labels={{ region: 'Avisos', dismiss: 'Cerrar' }} />);
    run(() => toast.error('broken'));
    expect(one('.boing-viewport').getAttribute('aria-label')).toBe('Avisos');
    expect(one('.boing-close').getAttribute('aria-label')).toBe('Cerrar');
  });

  it('writes announcements into the live regions', () => {
    render(<Toaster />);
    run(() => toast.info('Hello'));
    expect(one('[role=status]').textContent?.trim()).toBe('Hello');
    run(() => toast.error('Broken'));
    expect(one('[role=alert]').textContent?.trim()).toBe('Broken');
  });

  it('the close button of a sticky toast dismisses it', () => {
    render(<Toaster />);
    run(() => toast.error('Failed'));
    run(() => vi.advanceTimersByTime(450));
    run(() => one('.boing-close').click());
    expect(toast.getState().toasts[0]?.phase).toBe('closing');
    run(() => vi.advanceTimersByTime(340 + 220));
    expect(all('.boing-slot')).toHaveLength(0);
  });

  it('svgs carry explicit sizes', () => {
    render(<Toaster />);
    run(() => toast.error('Failed'));
    const icon = one('.boing-svg');
    expect(icon.getAttribute('width')).toBe('22');
    expect(icon.getAttribute('height')).toBe('22');
    const close = one('.boing-close svg');
    expect(close.getAttribute('width')).toBe('12');
    expect(close.getAttribute('height')).toBe('12');
  });

  it('puts the nonce on the injected style element', () => {
    render(<Toaster nonce="xyz" />);
    expect(one('style[data-toast]').getAttribute('nonce')).toBe('xyz');
  });

  it('mounts while a toast is already showing', () => {
    run(() => toast.info('early'));
    expect(() => render(<Toaster />)).not.toThrow();
    expect(all('.boing-slot')).toHaveLength(1);
  });

  it('adds a per-toast className to the pill', () => {
    render(<Toaster />);
    run(() => toast.info('styled', { className: 'fancy' }));
    expect(one('.boing').classList.contains('fancy')).toBe(true);
  });

  it('shows the repeat count as ×2', () => {
    render(<Toaster />);
    run(() => {
      toast.info('again');
      toast.info('again');
    });
    expect(one('.boing-count').textContent).toBe('×2');
  });

  it('renders buttons as secondary, action, close', () => {
    render(<Toaster />);
    run(() => {
      const id = toast.error('Failed');
      toast.update(id, { action: { label: 'Retry', onClick: () => undefined }, duration: 0 });
    });
    expect(all('.boing-body button').map((b) => b.className)).toEqual(['boing-action', 'boing-close']);
  });

  it('renders on the server without touching the DOM', () => {
    expect(renderToString(<Toaster />)).toContain('boing-viewport');
  });
});

describe('<Toaster> behavior', () => {
  it('list mode renders a held error and a later success as two slots', () => {
    toast.configure({ held: 'list' });
    render(<Toaster />);
    run(() => {
      toast.error('held');
      toast.success('quick');
    });
    expect(all('.boing-slot')).toHaveLength(2);
  });

  it('replace mode renders the same calls as one slot', () => {
    render(<Toaster />);
    run(() => {
      toast.error('held');
      toast.success('quick');
    });
    expect(all('.boing-slot')).toHaveLength(1);
  });

  it('StrictMode leaves one viewport and renders a toast once', () => {
    render(
      <StrictMode>
        <Toaster />
      </StrictMode>,
    );
    expect(all('.boing-viewport')).toHaveLength(1);
    run(() => toast.success('once'));
    expect(all('.boing-slot')).toHaveLength(1);
    expect(all('.boing-title')).toHaveLength(1);
    run(() => vi.advanceTimersByTime(450 + 1500));
    expect(one('.boing').hasAttribute('data-ready')).toBe(true);
  });

  it('Escape still works after one of two Toasters unmounts (A7)', () => {
    const first = render(<Toaster />);
    render(<Toaster />);
    first.unmount();
    run(() => toast.info('a'));
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(toast.getState().toasts[0]?.phase).toBe('closing');
  });

  it('Escape still works after a Toaster unmounts beside a vanilla toaster (A7)', () => {
    const unmountVanilla = mountToaster();
    const view = render(<Toaster />);
    view.unmount();
    run(() => toast.info('a'));
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(toast.getState().toasts[0]?.phase).toBe('closing');
    unmountVanilla();
  });

  it('re-parenting leaves no stale slot in the first container', () => {
    const first = document.createElement('div');
    const second = document.createElement('div');
    document.body.append(first, second);
    const view = render(<Toaster />, { container: first });
    run(() => toast.info('moving'));
    expect(first.querySelectorAll('.boing-slot')).toHaveLength(1);
    view.unmount();
    render(<Toaster />, { container: second });
    expect(first.querySelectorAll('.boing-slot')).toHaveLength(0);
    expect(second.querySelectorAll('.boing-slot')).toHaveLength(1);
    first.remove();
    second.remove();
  });
});
