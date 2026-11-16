import type { Metadata } from 'next';
import { Docs } from '@/components/docs/Docs';
import { contentMetadata } from '@/lib/content/metadata';
import page from '@/lib/content/pages/docs';

export const metadata: Metadata = contentMetadata(page);

/** Docs route: metadata from the content page; the body is rendered by components/docs/Docs. */
export default function Page() {
  return <Docs page={page} />;
}
