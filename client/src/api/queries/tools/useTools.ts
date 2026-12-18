import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { ToolsResponse } from '../../types';

export function useTools() {
  return useQuery({
    queryKey: queryKeys.tools.list(),
    queryFn: () => apiClient.get<ToolsResponse>(apiPaths.tools.list()),
    select: (data) => data.tools,
  });
}
