import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { MembersResponse } from '../../types';

export function useMembers() {
  return useQuery({
    queryKey: queryKeys.workspace.members(),
    queryFn: () => apiClient.get<MembersResponse>(apiPaths.workspace.members()),
    select: (data) => data.members,
  });
}
