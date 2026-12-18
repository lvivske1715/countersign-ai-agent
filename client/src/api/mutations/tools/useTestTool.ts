import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { ToolTestResult } from '../../types';

export function useTestTool() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, input }: { name: string; input: unknown }) =>
      apiClient.post<ToolTestResult>(apiPaths.tools.test(name), { input }),
    onError: (error) => {
      // A 403 can mean an admin changed this tool's access meanwhile: show the current state.
      if (error instanceof ApiError && error.status === 403) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.tools.all });
      }
    },
  });
}
