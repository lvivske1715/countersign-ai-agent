import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { DecideInput, DecideResponse } from '../../types';

export function useDecide() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ stepId, decision, note }: DecideInput) =>
      apiClient.post<DecideResponse>(apiPaths.approvals.decision(stepId), { decision, note }),
    onSettled: (_data, _error, { runId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.approvals.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.runs.detail(runId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.runs.lists() }),
      ]),
  });
}
