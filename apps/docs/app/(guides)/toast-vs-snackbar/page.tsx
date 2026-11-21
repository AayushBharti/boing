import type { Metadata } from 'next';
import { GuidePage } from '@/components/guide/GuidePage';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/toast-vs-snackbar';

export const metadata: Metadata = contentMetadata(page);

/** Guide page: toast versus snackbar naming and conventions (content in lib/content/pages). */
export default function Page() {
  return <GuidePage page={page} />;
}
