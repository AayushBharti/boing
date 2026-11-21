import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/undo-toast';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: act first and offer undo (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
