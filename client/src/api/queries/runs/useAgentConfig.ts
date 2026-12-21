import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { AgentConfig } from '../../types';

export function useAgentConfig() {
  return useQuery({
    queryKey: queryKeys.runs.config(),
    queryFn: () => apiClient.get<AgentConfig>(apiPaths.runs.config()),
  });
}
