import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { ContactsResponse } from '../../types';

export function useContacts(search = '') {
  return useQuery({
    queryKey: queryKeys.crm.contacts(search),
    queryFn: () => apiClient.get<ContactsResponse>(apiPaths.crm.contacts(), { search }),
    select: (data) => data.contacts,
    placeholderData: keepPreviousData,
  });
}
