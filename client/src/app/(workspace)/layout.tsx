import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layouts/AppLayout';
import { AuthGuard } from '@/features/auth/components/AuthGuard';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard mode="protected">
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  );
}
