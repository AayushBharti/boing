import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/nextjs-toast';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: toasts in the Next.js App Router (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
