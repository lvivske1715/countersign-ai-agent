import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { RunsParams, RunsResponse } from '../../types';

/** Polls while any listed run is still working, so statuses and costs update in place. */
export function useRuns(params: RunsParams = {}) {
  return useQuery({
    queryKey: queryKeys.runs.list(params),
    queryFn: () => apiClient.get<RunsResponse>(apiPaths.runs.list(), { ...params }),
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.runs.some((run) => run.status === 'running')
        ? 2_000
        : query.state.data?.runs.some((run) => run.status === 'awaiting_approval')
          ? 5_000
          : false,
  });
}
