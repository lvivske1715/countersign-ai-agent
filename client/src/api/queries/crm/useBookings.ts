import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../apiClient';
import { apiPaths } from '../../apiPaths';
import { queryKeys } from '../../queryKeys';
import type { BookingsResponse } from '../../types';

export function useBookings() {
  return useQuery({
    queryKey: queryKeys.crm.bookings(),
    queryFn: () => apiClient.get<BookingsResponse>(apiPaths.crm.bookings()),
  });
}
