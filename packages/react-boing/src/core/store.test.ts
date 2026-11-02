import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { ICONS } from './icons.ts';
import { createToaster, TIMING, toast } from './store.ts';
import { getSprings, setSprings } from './styles.ts';
import type { HeldMode, ToastItem, ToastType } from './types.ts';

const NBSP = ' ';

type Store = ReturnType<typeof createToaster>;

/**
 * Advances the mocked clock by each step in turn; returns nothing. Node's mock
 * clock jumps to the end of a tick before firing, so timers chained inside a
 * callback need their own step.
 */
function tick(...steps: number[]): void {
  for (const ms of steps) {
    mock.timers.tick(ms);
  }
}

/** Returns the toast with `id`, or undefined. */
function find(store: Store, id: string): ToastItem | undefined {
  return store.getState().toasts.find((t) => t.id === id);
}

/** Creates a store configured with the given held mode. */
function heldStore(held: HeldMode): Store {
  const store = createToaster();
  store.configure({ held });
  return store;
}

/** Returns the phases of all listed toasts in order. */
function phases(store: Store): string[] {
  return store.getState().toasts.map((t) => t.phase);
}

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

afterEach(() => {
  mock.timers.reset();
});

describe('defaults', () => {
  it('starts empty with the documented state and timing', () => {
    const store = createToaster();
    assert.deepEqual(store.getState(), {
      toasts: [],
      position: 'top-center',
      theme: 'system',
      labels: { region: 'Notifications', dismiss: 'Dismiss notification' },
      status: '',
      alert: '',
    });
    assert.deepEqual(TIMING, { openDelay: 450, closing: 340, exit: 220, duration: 5000 });
    assert.equal(typeof toast.success, 'function');
  });

  it('keeps the same state reference until something changes', () => {
    const store = createToaster();
    const first = store.getState();
    assert.equal(store.getState(), first);
    let calls = 0;
    const off = store.subscribe((...args: unknown[]) => {
      assert.equal(args.length, 0);
      calls++;
    });
    store.info('hi');
    assert.notEqual(store.getState(), first);
    assert.equal(calls, 1);
    off();
    store.info('other');
    assert.equal(calls, 1);
  });
});

describe('lifecycle', () => {
  it('walks enter → open → closing → exit → removed', () => {
    const store = createToaster();
    const id = store.success('hi');
    assert.equal(find(store, id)?.phase, 'enter');
    assert.equal(find(store, id)?.duration, 5000);
    tick(450);
    assert.equal(find(store, id)?.phase, 'open');
    tick(4999);
    assert.equal(find(store, id)?.phase, 'open');
    tick(1);
    assert.equal(find(store, id)?.phase, 'closing');
    tick(340);
    assert.equal(find(store, id)?.phase, 'exit');
    tick(219);
    assert.ok(find(store, id));
    tick(1);
    assert.equal(find(store, id), undefined);
  });

  it('loading stays, morphs in place on update, pauses and resumes', () => {
    const store = createToaster();
    const id = store.loading('saving');
    tick(10_000);
    assert.equal(find(store, id)?.phase, 'open');
    assert.equal(find(store, id)?.duration, 0);
    store.update(id, { type: 'success', title: 'done' });
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(find(store, id)?.type, 'success');
    assert.equal(find(store, id)?.title, 'done');
    assert.equal(find(store, id)?.duration, 5000);
    tick(1000);
    store.pause();
    tick(10_000);
    assert.equal(find(store, id)?.phase, 'open');
    store.resume();
    tick(3999);
    assert.equal(find(store, id)?.phase, 'open');
    tick(1);
    assert.equal(find(store, id)?.phase, 'closing');
  });

  it('pause and resume without id affect every toast; immediate dismiss skips closing', () => {
    const store = heldStore('list');
    const a = store.error('bad');
    const b = store.success('ok');
    tick(450);
    store.pause();
    tick(20_000);
    assert.deepEqual(phases(store), ['open', 'open']);
    store.resume();
    tick(5000);
    assert.equal(find(store, b)?.phase, 'closing');
    store.dismiss(a, { immediate: true });
    assert.equal(find(store, a)?.phase, 'exit');
    tick(220);
    assert.equal(find(store, a), undefined);
  });

  it('pausing one toast leaves the others running', () => {
    const store = heldStore('list');
    const keep = store.error('held', { duration: 3000 });
    tick(450);
    store.pause(keep);
    tick(5000);
    assert.equal(find(store, keep)?.phase, 'open');
    store.resume(keep);
    tick(3000);
    assert.equal(find(store, keep)?.phase, 'closing');
  });

  it('dismiss of a closing toast only jumps ahead when immediate', () => {
    const store = createToaster();
    const id = store.info('x');
    tick(450);
    store.dismiss(id);
    store.dismiss(id);
    tick(339);
    assert.equal(find(store, id)?.phase, 'closing');
    store.dismiss(id, { immediate: true });
    assert.equal(find(store, id)?.phase, 'exit');
    tick(220);
    assert.equal(store.getState().toasts.length, 0);
  });
});

describe('automatic duration and announcements', () => {
  it('errors and toasts with buttons stay; text lands in alert or status with NBSP toggling', () => {
    const store = heldStore('list');
    const err = store.error('Failed', { description: 'try again' });
    assert.equal(store.getState().alert, 'Failed. try again');
    assert.equal(store.getState().status, '');
    const ok = store.success('Saved', { action: { label: 'Undo', onClick: () => undefined } });
    assert.equal(store.getState().status, `Saved${NBSP}`);
    assert.equal(store.getState().alert, 'Failed. try again');
    tick(30_000);
    assert.equal(find(store, err)?.phase, 'open');
    assert.equal(find(store, ok)?.phase, 'open');
    assert.equal(find(store, ok)?.duration, 0);
  });

  it('identical consecutive announcements differ by a trailing NBSP', () => {
    const store = createToaster();
    store.info('same');
    const first = store.getState().status;
    store.dismiss(undefined, { immediate: true });
    tick(220);
    store.info('same');
    assert.notEqual(store.getState().status, first);
    assert.equal(store.getState().status, `same${NBSP}`);
  });

  it('an explicit duration wins over the automatic one', () => {
    const store = createToaster();
    const id = store.error('boom', { duration: 1000 });
    assert.equal(find(store, id)?.duration, 1000);
  });
});

describe('act', () => {
  it('a returned patch morphs the toast and removes the buttons', () => {
    const store = createToaster();
    const id = store.warning('Deleted', {
      action: { label: 'Undo', onClick: () => ({ type: 'success', title: 'Restored' }) },
      secondary: { label: 'Later', onClick: () => undefined },
    });
    tick(450);
    store.act(id);
    const item = find(store, id);
    assert.equal(item?.type, 'success');
    assert.equal(item?.title, 'Restored');
    assert.equal(item?.action, undefined);
    assert.equal(item?.secondary, undefined);
    assert.equal(item?.duration, 5000);
    assert.equal(store.getState().status, `Restored${NBSP}`);
  });

  it('returning nothing dismisses the toast', () => {
    const store = createToaster();
    let clicked = 0;
    const id = store.info('Hi', {
      secondary: {
        label: 'Close',
        onClick: () => {
          clicked++;
        },
      },
    });
    tick(450);
    store.act(id, 'secondary');
    assert.equal(clicked, 1);
    assert.equal(find(store, id)?.phase, 'closing');
  });
});

describe('repeats', () => {
  it('identical calls collapse into one toast with a count', () => {
    const store = createToaster();
    const a = store.info('x');
    const b = store.info('x');
    assert.equal(a, b);
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(find(store, a)?.count, 2);
  });

  it('a repeat resets the remaining time without announcing', () => {
    const store = createToaster();
    let sounds = 0;
    store.configure({ sound: () => sounds++ });
    const id = store.info('x');
    tick(450 + 4000);
    const status = store.getState().status;
    store.info('x');
    assert.equal(sounds, 1);
    assert.equal(store.getState().status, status);
    tick(4999);
    assert.equal(find(store, id)?.phase, 'open');
    tick(1);
    assert.equal(find(store, id)?.phase, 'closing');
  });

  it('a different type, title or description is not a repeat', () => {
    for (const [type, title, description] of [
      ['success', 'x', undefined],
      ['info', 'y', undefined],
      ['info', 'x', 'more'],
    ] as Array<[ToastType, string, string | undefined]>) {
      const store = createToaster();
      const first = store.info('x');
      const next = store.show(type, title, description ? { description } : {});
      assert.notEqual(next, first);
      assert.equal(store.getState().toasts[0]?.count, 1);
    }
  });

  it('an empty description does not match a missing one (A1)', () => {
    const store = createToaster();
    store.info('first');
    const morphed = store.info('x');
    assert.equal(store.getState().toasts[0]?.description, '');
    const next = store.info('x');
    assert.notEqual(next, morphed, 'not folded: a new caller id morphs the toast instead');
    assert.equal(store.getState().toasts[0]?.count, 1);
  });

  it('a caller-chosen id leaves the toast-N counter alone (A2)', () => {
    const store = createToaster();
    store.configure({ held: 'list' });
    const a = store.error('a');
    store.error('b', { id: 'mine' });
    const c = store.error('c');
    assert.equal(a, 'toast-1');
    assert.equal(c, 'toast-2');
  });

  it('options like an id or a button disable repeat detection', () => {
    const store = createToaster();
    const first = store.info('x');
    const second = store.info('x', { meta: 'now' });
    assert.notEqual(first, second);
    assert.equal(store.getState().toasts[0]?.count, 1);
  });
});

describe('replace mode', () => {
  it('a second show morphs the first and only the newest caller may update', () => {
    const store = createToaster();
    const first = store.loading('one');
    const second = store.info('two');
    assert.notEqual(first, second);
    assert.equal(store.getState().toasts.length, 1);
    const [item] = store.getState().toasts;
    assert.equal(item?.id, first, 'the original element id is kept');
    assert.equal(item?.title, 'two');
    assert.equal(item?.type, 'info');
    store.update(first, { title: 'stale' });
    assert.equal(store.getState().toasts[0]?.title, 'two');
    store.update(second, { title: 'fresh' });
    assert.equal(store.getState().toasts[0]?.title, 'fresh');
    store.dismiss(second);
    assert.equal(store.getState().toasts[0]?.phase, 'closing');
  });

  it('a morph resets count and clears options that are not given', () => {
    const store = createToaster();
    store.info('x');
    store.info('x');
    const id = store.success('y', { meta: 'm', className: 'c', progress: 0.5 });
    store.success('z');
    const [item] = store.getState().toasts;
    assert.equal(item?.count, 1);
    assert.equal(item?.meta, undefined);
    assert.equal(item?.className, undefined);
    assert.equal(item?.progress, undefined);
    assert.equal(item?.description, '');
    assert.ok(id.startsWith('toast-'));
  });

  it('showing a success over an error morphs the error', () => {
    const store = createToaster();
    store.error('bad');
    store.success('good');
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(store.getState().toasts[0]?.type, 'success');
  });
});

describe('sound', () => {
  it('is off by default', () => {
    const store = createToaster();
    const AudioCtx = mock.fn();
    (globalThis as Record<string, unknown>).AudioContext = AudioCtx;
    try {
      store.success('quiet');
      assert.equal(AudioCtx.mock.callCount(), 0);
    } finally {
      Reflect.deleteProperty(globalThis, 'AudioContext');
    }
  });

  it('a sound function hears every announced type but not progress ticks', () => {
    const store = createToaster();
    const heard: ToastType[] = [];
    store.configure({ sound: (type) => heard.push(type) });
    const id = store.loading('upload', { progress: 0 });
    store.update(id, { progress: 0.5, description: '50%' });
    store.update(id, { progress: 1 });
    store.update(id, { type: 'success', title: 'Uploaded', progress: null });
    store.error('broke');
    assert.deepEqual(heard, ['loading', 'success', 'error']);
  });
});

describe('configure', () => {
  it('merges labels and ignores undefined keys', () => {
    const store = createToaster();
    store.configure({ labels: { region: 'Avisos' } });
    assert.deepEqual(store.getState().labels, { region: 'Avisos', dismiss: 'Dismiss notification' });
    store.configure({ labels: { region: undefined } });
    assert.equal(store.getState().labels.region, 'Avisos');
  });

  it('always publishes a new state', () => {
    const store = createToaster();
    const before = store.getState();
    let calls = 0;
    store.subscribe(() => calls++);
    store.configure({});
    assert.notEqual(store.getState(), before);
    assert.equal(calls, 1);
    store.configure({ position: 'bottom-left', theme: 'dark' });
    assert.equal(store.getState().position, 'bottom-left');
    assert.equal(store.getState().theme, 'dark');
  });

  it('replaces icons and ignores empty lists', () => {
    const store = createToaster();
    const before = ICONS.error;
    store.configure({ icons: { success: ['M1 1'], error: [] } });
    assert.deepEqual(ICONS.success, ['M1 1']);
    assert.equal(ICONS.error, before);
  });

  it('retunes springs', () => {
    const store = createToaster();
    store.configure({ springs: { stack: { stiffness: 100, damping: 20 } } });
    assert.equal(getSprings().stack.duration, 925);
    setSprings({ stack: { stiffness: 400, damping: 36 } });
  });
});

describe('className', () => {
  it('is stored and can be changed or removed with update', () => {
    const store = createToaster();
    const id = store.info('x', { className: 'brand' });
    assert.equal(find(store, id)?.className, 'brand');
    store.update(id, { className: 'other' });
    assert.equal(find(store, id)?.className, 'other');
    store.update(id, { className: null });
    assert.equal(find(store, id)?.className, undefined);
    assert.ok(!('className' in (find(store, id) ?? {})));
  });
});

describe('list mode', () => {
  it('keeps a held toast and a quick toast in separate slots', () => {
    const store = heldStore('list');
    const err = store.error('held');
    const ok = store.success('quick');
    assert.notEqual(err, ok);
    assert.equal(store.getState().toasts.length, 2);
    store.info('another');
    const [a, b] = store.getState().toasts;
    assert.equal(store.getState().toasts.length, 2);
    assert.equal(a?.type, 'error');
    assert.equal(a?.title, 'held');
    assert.equal(b?.id, ok);
    assert.equal(b?.title, 'another');
  });

  it('with nothing held, a second call morphs the visible toast', () => {
    const store = heldStore('list');
    store.success('a');
    store.info('b');
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(store.getState().toasts[0]?.title, 'b');
  });

  it('loading is not held, so a later call morphs it', () => {
    const store = heldStore('list');
    store.loading('wait');
    store.success('done');
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(store.getState().toasts[0]?.type, 'success');
  });

  it('a holding toast does not replace a held one', () => {
    const store = heldStore('list');
    store.error('first');
    store.error('second');
    assert.equal(store.getState().toasts.length, 2);
  });
});

describe('queue mode', () => {
  it('new toasts wait behind a held one and appear in order', () => {
    const store = heldStore('queue');
    const err = store.error('held');
    const a = store.success('first');
    const b = store.info('second');
    assert.deepEqual(
      store.getState().toasts.map((t) => t.id),
      [err],
    );
    store.dismiss(err);
    tick(340, 220);
    assert.deepEqual(
      store.getState().toasts.map((t) => t.title),
      ['first'],
    );
    assert.equal(store.getState().toasts[0]?.id, a);
    tick(450, 5000, 340, 220);
    assert.equal(store.getState().toasts[0]?.id, b);
    assert.equal(store.getState().toasts[0]?.title, 'second');
    assert.equal(store.getState().toasts.length, 1);
  });

  it('update on a waiting caller changes what will be shown', () => {
    const store = heldStore('queue');
    const err = store.error('held');
    const waiting = store.loading('pending');
    store.update(waiting, { type: 'success', title: 'ready', description: 'all good' });
    store.dismiss(err, { immediate: true });
    tick(220);
    const [item] = store.getState().toasts;
    assert.equal(item?.id, waiting);
    assert.equal(item?.type, 'success');
    assert.equal(item?.title, 'ready');
    assert.equal(item?.description, 'all good');
    assert.equal(item?.duration, 5000);
  });

  it('dismissing a waiting caller removes it from the line', () => {
    const store = heldStore('queue');
    const err = store.error('held');
    const waiting = store.info('later');
    store.dismiss(waiting);
    store.dismiss(err, { immediate: true });
    tick(220);
    assert.equal(store.getState().toasts.length, 0);
  });

  it('dismiss() with no id empties the line too', () => {
    const store = heldStore('queue');
    store.error('held');
    store.info('later');
    store.dismiss();
    tick(340, 220);
    assert.equal(store.getState().toasts.length, 0);
  });

  it('a quick toast is morphed rather than queued when nothing is held', () => {
    const store = heldStore('queue');
    store.info('a');
    store.success('b');
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(store.getState().toasts[0]?.title, 'b');
  });
});

describe('promise', () => {
  it('turns a loading toast into success or error', async () => {
    const store = createToaster();
    const value = await store.promise(Promise.resolve(3), {
      loading: 'Working',
      success: (n) => `Got ${n}`,
      error: 'Nope',
    });
    assert.equal(value, 3);
    await Promise.resolve();
    assert.equal(store.getState().toasts[0]?.type, 'success');
    assert.equal(store.getState().toasts[0]?.title, 'Got 3');

    const failing = store.promise(() => Promise.reject(new Error('x')), {
      loading: 'Again',
      success: 'ok',
      error: (e) => (e as Error).message,
    });
    await assert.rejects(failing);
    await Promise.resolve();
    const last = store.getState().toasts.at(-1);
    assert.equal(last?.type, 'error');
    assert.equal(last?.title, 'x');
  });
});

describe('review focus', () => {
  it('20 shows in one tick settle into a valid state', () => {
    const store = createToaster();
    for (let i = 0; i < 20; i++) {
      store.show(i % 2 ? 'info' : 'error', `t${i}`);
    }
    assert.equal(store.getState().toasts.length, 1);
    tick(450);
    assert.deepEqual(phases(store), ['open']);
    store.dismiss();
    tick(340, 220);
    assert.equal(store.getState().toasts.length, 0);
  });

  it('an update during exit does not resurrect the toast', () => {
    const store = createToaster();
    const id = store.info('x');
    store.dismiss(id, { immediate: true });
    store.update(id, { type: 'error', title: 'back?' });
    assert.equal(find(store, id)?.phase, 'exit');
    tick(220);
    assert.equal(find(store, id), undefined);
    tick(10_000);
    assert.equal(store.getState().toasts.length, 0);
  });

  it('dismiss during enter still removes after closing and exit', () => {
    const store = createToaster();
    const id = store.success('x');
    store.dismiss(id);
    assert.equal(find(store, id)?.phase, 'closing');
    tick(340);
    assert.equal(find(store, id)?.phase, 'exit');
    tick(220);
    assert.equal(find(store, id), undefined);
  });

  it('callers forget a toast once it is removed', () => {
    const store = createToaster();
    store.info('a');
    const second = store.info('b');
    store.dismiss(second, { immediate: true });
    tick(220);
    store.update(second, { title: 'ghost' });
    assert.equal(store.getState().toasts.length, 0);
  });
});

describe('explicit ids never duplicate (A4)', () => {
  it('reusing the id of a closing toast replaces it with a fresh one', () => {
    const store = createToaster();
    store.success('one', { id: 'x' });
    tick(450);
    store.dismiss('x');
    tick(100);
    store.success('two', { id: 'x' });
    const matches = store.getState().toasts.filter((t) => t.id === 'x');
    assert.equal(matches.length, 1);
    assert.equal(matches[0]?.phase, 'enter');
    assert.equal(matches[0]?.title, 'two');
    tick(450);
    assert.equal(find(store, 'x')?.phase, 'open');
    tick(5000, 340);
    assert.equal(find(store, 'x')?.phase, 'exit');
  });

  it('old closing timers do not touch the replacement', () => {
    const store = createToaster();
    store.info('one', { id: 'x' });
    store.dismiss('x', { immediate: true });
    store.info('two', { id: 'x', duration: 0 });
    tick(220, 450);
    assert.deepEqual(phases(store), ['open']);
    assert.equal(find(store, 'x')?.title, 'two');
  });

  it('in list mode a matching open id is morphed even when held', () => {
    const store = heldStore('list');
    store.error('e', { id: 'y' });
    store.success('s', { id: 'y' });
    const matches = store.getState().toasts.filter((t) => t.id === 'y');
    assert.equal(matches.length, 1);
    assert.equal(matches[0]?.type, 'success');
    assert.equal(matches[0]?.title, 's');
  });

  it('in queue mode a matching open id is morphed instead of queued', () => {
    const store = heldStore('queue');
    store.error('e', { id: 'q' });
    store.success('s', { id: 'q' });
    assert.equal(store.getState().toasts.length, 1);
    assert.equal(find(store, 'q')?.type, 'success');
  });
});

describe('promise robustness (A6)', () => {
  /** Waits a few event-loop turns so unhandled rejections get reported; returns a promise. */
  async function settle(): Promise<void> {
    for (let i = 0; i < 3; i += 1) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
  }

  it('a synchronous throw from the factory becomes the error toast and a rejection', async () => {
    const store = createToaster();
    const boom = new Error('sync');
    const result = store.promise(
      () => {
        throw boom;
      },
      { loading: 'Working', success: 'ok', error: (e) => (e as Error).message },
    );
    await assert.rejects(result, (e) => e === boom);
    await Promise.resolve();
    const item = store.getState().toasts[0];
    assert.equal(item?.type, 'error');
    assert.equal(item?.title, 'sync');
  });

  it('a throwing success message turns the toast into an error', async () => {
    const store = createToaster();
    const value = await store.promise(Promise.resolve(1), {
      loading: 'Working',
      success: () => {
        throw new Error('bad message');
      },
      error: (e) => `Failed: ${(e as Error).message}`,
    });
    assert.equal(value, 1);
    await settle();
    const item = store.getState().toasts[0];
    assert.equal(item?.type, 'error');
    assert.equal(item?.title, 'Failed: bad message');
  });

  it('a throwing error message falls back to the title Error', async () => {
    const store = createToaster();
    const result = store.promise(Promise.reject(new Error('x')), {
      loading: 'Working',
      success: 'ok',
      error: () => {
        throw new Error('bad message');
      },
    });
    await assert.rejects(result);
    await settle();
    const item = store.getState().toasts[0];
    assert.equal(item?.type, 'error');
    assert.equal(item?.title, 'Error');
  });

  it('never leaves an unhandled rejection behind', async () => {
    const seen: unknown[] = [];
    /** Records an unhandled rejection reason; returns nothing. */
    const onUnhandled = (reason: unknown): void => {
      seen.push(reason);
    };
    process.on('unhandledRejection', onUnhandled);
    try {
      const store = createToaster();
      /** Throws from a message function; returns nothing. */
      const throwing = (): never => {
        throw new Error('message');
      };
      store.promise(Promise.resolve(1), { loading: 'a', success: throwing, error: throwing });
      store.promise(Promise.reject(new Error('r')), { loading: 'b', success: 'ok', error: throwing });
      store.promise(Promise.reject(new Error('r2')), { loading: 'c', success: 'ok', error: 'no' });
      store.promise(
        () => {
          throw new Error('s');
        },
        { loading: 'd', success: 'ok', error: throwing },
      );
      await settle();
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
    assert.deepEqual(seen, []);
  });
});
