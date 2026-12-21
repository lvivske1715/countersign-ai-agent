import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { RunDetail } from '../../types';

export function useCancelRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.post<RunDetail>(apiPaths.runs.cancel(id)),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.runs.detail(detail.run.id), detail);
      void queryClient.invalidateQueries({ queryKey: queryKeys.runs.lists() });
    },
    // Already finished elsewhere: show the run as it really is.
    onError: (_error, id) => queryClient.invalidateQueries({ queryKey: queryKeys.runs.detail(id) }),
  });
}
