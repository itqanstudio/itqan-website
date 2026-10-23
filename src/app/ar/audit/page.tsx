import type { Metadata } from 'next';
import { bookingCopyFor } from '@/content/v3/booking-audit';
import { pageMeta } from '@/lib/v3/seo';
import { parseHostSlug } from '@/lib/crm/slug';
import { BookPage } from '@/components/v3/booking/BookPage';

// Free times and the round come from the CRM on every request; never prerendered at build time.
export const dynamic = 'force-dynamic';

const t = bookingCopyFor('ar', 'audit');
export const metadata: Metadata = pageMeta({ lang: 'ar', title: t.metaTitle, description: t.metaDescription, enPath: '/audit' });

export default function Page({ searchParams }: { searchParams: { with?: string | string[] } }) {
  return <BookPage lang="ar" topic="audit" withSlug={parseHostSlug(searchParams.with)} />;
}
