import { toast } from 'react-boing';
import { BASE } from '@/lib/looks';

/** Dot colours from the dark toast theme, since the hero they sit on is dark. */
const DOT = BASE.dark;

export type DemoId = 'success' | 'error' | 'promise' | 'undo' | 'progress';

/** Stops whatever a demo left running (timers). */
type Cleanup = () => void;

interface Demo {
  id: DemoId;
  /** Button label in the hero's Try row. scripts/record-demo.mjs clicks demos by these names. */
  label: string;
  /** Status colour (CSS colour) of the dot beside the label. */
  dot: string;
  /** The call a developer would write for this toast, shown on the feature row that runs it. */
  code: string;
  /** Shows the demo's toast. Returns a cleanup that stops its timers. */
  play: () => Cleanup;
}

const PROGRESS_STEP_MS = 110;
const PROGRESS_STEP = 0.04;

/** No-op cleanup for demos that leave nothing running. */
const none: Cleanup = () => undefined;

/** Resolves after `ms` milliseconds. Returns the promise. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Loading toast that fills a progress bar, then turns into success. Returns a cleanup that stops the ticker. */
function playProgress(): Cleanup {
  const id = toast.loading('Uploading 0%', { progress: 0 });
  let n = 0;
  const tick = setInterval(() => {
    n = Math.min(1, n + PROGRESS_STEP);
    if (n < 1) {
      toast.update(id, { title: `Uploading ${Math.round(n * 100)}%`, progress: n });
      return;
    }
    clearInterval(tick);
    toast.update(id, { type: 'success', title: 'Upload complete', description: 'photo.raw', progress: null });
  }, PROGRESS_STEP_MS);
  return () => clearInterval(tick);
}

/** The home page's demos, in Try-row order. Each plays a live toast on the page. */
export const DEMOS: readonly Demo[] = [
  {
    id: 'success',
    label: 'Success',
    dot: DOT.success,
    code: "toast.success('Changes saved')",
    play: () => {
      void toast.success('Changes saved');
      return none;
    },
  },
  {
    id: 'error',
    label: 'Error',
    dot: DOT.error,
    code: "toast.error('Payment failed', { description })",
    play: () => {
      void toast.error('Payment failed', { description: 'Your card was declined. Try another card.' });
      return none;
    },
  },
  {
    id: 'promise',
    label: 'Promise',
    dot: DOT.info,
    code: 'toast.promise(upload(), { loading, success })',
    play: () => {
      void toast.promise(wait(2000), { loading: 'Uploading photo…', success: 'Photo uploaded', error: 'Upload failed. Try again.' });
      return none;
    },
  },
  {
    id: 'undo',
    label: 'Undo',
    dot: '#b7cdff',
    code: "toast.success('Message deleted', { action })",
    play: () => {
      void toast.success('Message deleted', { action: { label: 'Undo', onClick: () => ({ type: 'success', title: 'Message restored' }) }, duration: 8000 });
      return none;
    },
  },
  { id: 'progress', label: 'Progress', dot: DOT.warning, code: "toast.loading('Uploading 0%', { progress: 0 })", play: playProgress },
];

/** Cleanup of the demo playing now; one demo runs at a time across the whole page. */
let current: Cleanup | undefined;

/** Stops whatever demo is running (its timers), then plays demo `id`. Returns nothing. */
export function runDemo(id: DemoId): void {
  current?.();
  current = DEMOS.find((d) => d.id === id)?.play();
}

/** Stops the running demo's timers, if any. Returns nothing. */
export function stopDemo(): void {
  current?.();
  current = undefined;
}
