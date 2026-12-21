import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { RunDetail } from '../../types';

/** Polls every second while the agent is working, so the log fills in step by step. */
export function useRun(id: string) {
  return useQuery({
    queryKey: queryKeys.runs.detail(id),
    queryFn: () => apiClient.get<RunDetail>(apiPaths.runs.detail(id)),
    refetchInterval: (query) => (query.state.data?.run.status === 'running' ? 1_000 : false),
    retry: (count, error) => !('status' in error && error.status === 404) && count < 2,
  });
}
