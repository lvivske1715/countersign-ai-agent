import type { Metadata } from 'next';
import { AgentConsolePage } from '@/features/agent/components/AgentConsolePage';

export const metadata: Metadata = { title: 'Agent console' };

export default function Page() {
  return <AgentConsolePage />;
}
