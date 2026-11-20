import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/react-hot-toast-alternative';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: Boing compared with react-hot-toast (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
