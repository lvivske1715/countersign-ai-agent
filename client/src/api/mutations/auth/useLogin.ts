import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { LoginInput, Session } from '../../types';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LoginInput) => apiClient.post<Session>(apiPaths.auth.login(), input),
    onSuccess: (session) => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.auth.session(), session);
    },
  });
}
