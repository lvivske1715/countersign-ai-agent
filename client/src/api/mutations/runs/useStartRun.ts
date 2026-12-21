import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { Run, StartRunInput } from '../../types';

export function useStartRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: StartRunInput) => apiClient.post<{ run: Run }>(apiPaths.runs.list(), input),
    onSuccess: ({ run }) => {
      queryClient.setQueryData(queryKeys.runs.detail(run.id), { run, steps: [] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.runs.lists() });
    },
  });
}
