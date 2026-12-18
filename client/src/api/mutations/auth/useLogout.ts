import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiClient.post<void>(apiPaths.auth.logout()),
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(queryKeys.auth.session(), null);
    },
  });
}
