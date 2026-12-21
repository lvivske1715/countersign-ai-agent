import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { Session, Workspace } from '../../types';

export function useUpdateSpendCap() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (runSpendCapUsd: number) =>
      apiClient.put<{ workspace: Workspace }>(apiPaths.workspace.spendCap(), { runSpendCapUsd }),
    onSuccess: ({ workspace }) => {
      queryClient.setQueryData<Session | null>(queryKeys.auth.session(), (session) =>
        session ? { ...session, workspace } : session,
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.runs.config() });
    },
  });
}
