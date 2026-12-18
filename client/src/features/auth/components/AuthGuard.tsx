'use client';

import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { FullScreenLoader } from '@/components/ui/FullScreenLoader';
import { useSession } from '@/api';
import { Links } from '@/config/paths';

interface AuthGuardProps {
  mode: 'protected' | 'guest';
  children: ReactNode;
}

export function AuthGuard({ mode, children }: AuthGuardProps) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = mode === 'protected' ? Boolean(session) : !session;

  useEffect(() => {
    if (isPending || allowed) {
      return;
    }

    if (mode === 'protected') {
      const next =
        pathname && pathname !== Links.index ? `?next=${encodeURIComponent(pathname)}` : '';

      router.replace(`${Links.login}${next}`);
    } else {
      router.replace(Links.index);
    }
  }, [allowed, isPending, mode, pathname, router]);

  if (isPending || !allowed) {
    return <FullScreenLoader />;
  }

  return children;
}
