import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { RoleMatrix } from '../../types';

export function useRoleMatrix() {
  return useQuery({
    queryKey: queryKeys.workspace.roles(),
    queryFn: () => apiClient.get<RoleMatrix>(apiPaths.workspace.roles()),
    staleTime: 10 * 60_000,
  });
}
