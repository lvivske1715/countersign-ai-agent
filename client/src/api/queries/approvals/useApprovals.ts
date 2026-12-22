import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { ApprovalsResponse, ApprovalView } from '../../types';

export function useApprovals(view: ApprovalView = 'pending', { enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.approvals.list(view),
    queryFn: () => apiClient.get<ApprovalsResponse>(apiPaths.approvals.list(), { view }),
    placeholderData: keepPreviousData,
    refetchInterval: view === 'pending' ? 5_000 : false,
    enabled,
  });
}
