import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { EmailsResponse } from '../../types';

export function useEmails() {
  return useQuery({
    queryKey: queryKeys.crm.emails(),
    queryFn: () => apiClient.get<EmailsResponse>(apiPaths.crm.emails()),
    select: (data) => data.emails,
  });
}
