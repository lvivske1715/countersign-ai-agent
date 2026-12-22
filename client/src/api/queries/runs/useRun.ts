import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { RunDetail } from '../../types';

export function useRun(id: string) {
  return useQuery({
    queryKey: queryKeys.runs.detail(id),
    queryFn: () => apiClient.get<RunDetail>(apiPaths.runs.detail(id)),
    refetchInterval: (query) => {
      const status = query.state.data?.run.status;

      return status === 'running' ? 1_000 : status === 'awaiting_approval' ? 4_000 : false;
    },
    retry: (count, error) => !('status' in error && error.status === 404) && count < 2,
  });
}
