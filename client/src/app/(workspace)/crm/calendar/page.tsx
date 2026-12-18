import type { Metadata } from 'next';
import { CalendarPage } from '@/features/crm/components/CalendarPage';

export const metadata: Metadata = { title: 'Calendar' };

export default function Page() {
  return <CalendarPage />;
}
