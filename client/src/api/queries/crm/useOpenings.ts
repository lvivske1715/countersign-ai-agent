import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { OpeningsParams, OpeningsResponse } from '../../types';

export function useOpenings(params: OpeningsParams) {
  return useQuery({
    queryKey: queryKeys.crm.openings(params),
    queryFn: () => apiClient.get<OpeningsResponse>(apiPaths.crm.openings(), { ...params }),
    placeholderData: keepPreviousData,
  });
}
