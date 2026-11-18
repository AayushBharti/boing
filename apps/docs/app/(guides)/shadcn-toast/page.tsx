import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/shadcn-toast';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: Boing in a shadcn/ui project (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
