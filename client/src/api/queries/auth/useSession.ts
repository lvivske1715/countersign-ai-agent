import { useQuery } from '@tanstack/react-query';
import { ApiError, apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { Session } from '../../types';

async function fetchSession(): Promise<Session | null> {
  try {
    return await apiClient.get<Session>(apiPaths.auth.me());
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export function useSession() {
  return useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: fetchSession,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
