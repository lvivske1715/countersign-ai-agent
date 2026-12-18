import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { Tool, ToolsResponse, UpdateToolPolicyInput } from '../../types';

export function useUpdateToolPolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, ...policy }: UpdateToolPolicyInput) =>
      apiClient.put<{ tool: Tool }>(apiPaths.tools.policy(name), policy),
    onSuccess: ({ tool }) => {
      queryClient.setQueryData<ToolsResponse>(queryKeys.tools.list(), (data) =>
        data ? { tools: data.tools.map((t) => (t.name === tool.name ? tool : t)) } : data,
      );
    },
  });
}
