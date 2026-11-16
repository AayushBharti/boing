import { toast } from 'react-boing';
import type { ExampleName } from '@/lib/content/types';

export type { ExampleName };

/** Timeouts still waiting from the example that ran last; cleared when another example starts. */
let pending: ReturnType<typeof setTimeout>[] = [];

/** Schedules `fn` after `ms` as a step of the current example, so the next run can cancel it. Returns nothing. */
function later(ms: number, fn: () => void): void {
  pending.push(setTimeout(fn, ms));
}

/** A promise that resolves with `value` after `ms`, as a cancellable step (cancelled steps simply never settle). */
function wait<T>(ms: number, value: T): Promise<T> {
  return new Promise((resolve) => later(ms, () => resolve(value)));
}

/** The docs samples as playable steps. Each mirrors the code block that carries its Run button (lib/content/pages/docs.ts). */
const EXAMPLES: Record<ExampleName, () => void> = {
  show: () => {
    toast.success('Changes published');
    later(1400, () => toast.error('Could not reach the server', { description: 'Check your connection and try again.' }));
    later(3600, () => toast.show('warning', 'Storage almost full', { meta: '92%' }));
  },
  promise: () => {
    void toast.promise(wait(1600, { name: 'Ada' }), {
      loading: 'Uploading avatar…',
      success: (user) => `Looking good, ${user.name}`,
      error: 'Upload failed',
    });
  },
  progress: () => {
    const id = toast.loading('Syncing photos…', { progress: 0 });
    [0.25, 0.5, 0.75, 1].forEach((progress, i) => later(450 * (i + 1), () => toast.update(id, { progress })));
    later(2300, () => toast.update(id, { type: 'success', title: 'Photos synced', progress: null }));
  },
  undo: () => {
    toast.success('Card archived', {
      duration: 6000,
      action: { label: 'Undo', onClick: () => ({ type: 'info', title: 'Card restored' }) },
    });
  },
  sound: () => {
    toast.configure({ sound: true, volume: 0.5 });
    toast.success('Payment received');
    later(1200, () => toast.error('Card declined'));
  },
};

/**
 * Plays a docs example as real toasts. Steps still pending from the previous example are cancelled first, so two
 * quick Runs never interleave. Returns nothing.
 */
export function runExample(name: ExampleName): void {
  for (const id of pending) {
    clearTimeout(id);
  }
  pending = [];
  EXAMPLES[name]();
}
