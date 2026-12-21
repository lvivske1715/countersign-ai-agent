import type { Metadata } from 'next';
import { RunsPage } from '@/features/runs/components/RunsPage';

export const metadata: Metadata = { title: 'Run log' };

export default function Page() {
  return <RunsPage />;
}
