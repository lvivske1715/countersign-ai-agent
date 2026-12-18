import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FullScreenLoader } from '@/components/ui/FullScreenLoader';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { LoginScreen } from '@/features/auth/components/LoginScreen';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <AuthGuard mode="guest">
      <Suspense fallback={<FullScreenLoader />}>
        <LoginScreen />
      </Suspense>
    </AuthGuard>
  );
}
