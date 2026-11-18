'use client';
import { useEffect } from 'react';
import { toast } from 'react-boing';
import { SITE_SOUND } from '@/components/toaster';
import type { DemoName } from '@/lib/content/types';

const RUN = {
  success: () => void toast.success('Saved'),
  error: () => void toast.error('Payment failed', { description: 'Card declined' }),
  promise: () =>
    void toast.promise(new Promise((r) => setTimeout(r, 1600)), { loading: 'Saving…', success: 'Saved', error: 'Failed' }),
  undo: () =>
    void toast.success('Message deleted', {
      action: { label: 'Undo', onClick: () => ({ type: 'info', title: 'Restored' }) },
    }),
  progress: () => {
    const id = toast.loading('Uploading photo…', { progress: 0 });
    [0.3, 0.6, 0.9].forEach((p, i) => setTimeout(() => toast.update(id, { progress: p }), 500 * (i + 1)));
    setTimeout(() => toast.update(id, { type: 'success', title: 'Photo uploaded', progress: null }), 2200);
  },
} satisfies Record<DemoName, () => void>;

/** A demo button name; the content model's `demo` block lists these. */
export type Demo = DemoName;

const LABEL: Record<Demo, string> = { success: 'Success', error: 'Error', promise: 'Promise', undo: 'Undo', progress: 'Progress' };

/** White ring button (DESIGN.md §4 demo buttons): 36px tall, press feedback via btn-press. */
const BUTTON =
  'btn-press inline-flex min-h-9 cursor-pointer items-center rounded-btn bg-white px-3.5 text-[14px] font-medium text-ink shadow-ring [-webkit-tap-highlight-color:transparent] hover:bg-paper-hover hover:shadow-card';

/** "Try it" row for a guide: each button fires the real toast for its demo. */
export function DemoButtons({ demos }: { demos: Demo[] }) {
  useEffect(() => {
    toast.configure({ position: 'bottom-center', theme: 'system', held: 'replace', sound: SITE_SOUND });
  }, []);
  return (
    <div className="mt-6 mb-2 flex flex-wrap items-center gap-2" role="group" aria-label="Try the toast">
      <span className="mr-1 text-[14px] text-text-2">Try it</span>
      {demos.map((d) => (
        <button key={d} type="button" className={BUTTON} onClick={RUN[d]}>{LABEL[d]}</button>
      ))}
    </div>
  );
}
