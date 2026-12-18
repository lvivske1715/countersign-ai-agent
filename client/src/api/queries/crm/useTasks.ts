import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { TasksResponse, TaskStatus } from '../../types';

export function useTasks(status?: TaskStatus) {
  return useQuery({
    queryKey: queryKeys.crm.tasks(status),
    queryFn: () => apiClient.get<TasksResponse>(apiPaths.crm.tasks(), { status }),
    select: (data) => data.tasks,
    placeholderData: keepPreviousData,
  });
}
