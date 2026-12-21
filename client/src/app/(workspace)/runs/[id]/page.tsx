import type { Metadata } from 'next';
import { RunDetailPage } from '@/features/runs/components/RunDetailPage';

export const metadata: Metadata = { title: 'Run' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <RunDetailPage id={id} />;
}
