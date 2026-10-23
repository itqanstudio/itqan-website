import type { Metadata } from 'next';
import { bookingCopyFor } from '@/content/v3/booking-audit';
import { CancelPage } from '@/components/v3/booking/CancelPage';

export const dynamic = 'force-dynamic';

type Props = { params: { token: string }; searchParams: { topic?: string | string[] } };

export function generateMetadata({ searchParams }: Props): Metadata {
  const topic = searchParams.topic === 'audit' ? 'audit' : 'briefing';
  return { title: bookingCopyFor('ar', topic).cancel.metaTitle, robots: { index: false, follow: false } };
}

export default function Page({ params, searchParams }: Props) {
  return <CancelPage lang="ar" token={params.token} audit={searchParams.topic === 'audit'} />;
}
