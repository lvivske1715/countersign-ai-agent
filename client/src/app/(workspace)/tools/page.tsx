import type { Metadata } from 'next';
import { ToolsPage } from '@/features/tools/components/ToolsPage';

export const metadata: Metadata = { title: 'Tools & access' };

export default function Page() {
  return <ToolsPage />;
}
