import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/loading-toast';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: loading to success or error in one toast (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
