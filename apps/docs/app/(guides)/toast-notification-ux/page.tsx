import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/toast-notification-ux';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: when to use a toast and for how long (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
