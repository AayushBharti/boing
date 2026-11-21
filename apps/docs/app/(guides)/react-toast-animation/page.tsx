import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/react-toast-animation';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: React toast animation with springs, morphing and reduced motion (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
