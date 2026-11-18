import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/react-toast';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: install and use Boing in a React app (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
