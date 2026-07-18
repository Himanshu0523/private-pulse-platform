import { useQuery } from '@tanstack/react-query'
import { getNotifications } from '../api/notifications'

export function useNotifications() {
  // Temporarily use standard useQuery instead of useInfiniteQuery
  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: () => getNotifications({ page: 1, limit: 20 }),
    // Force it to run immediately
    enabled: true,
  });

  // Transform the response to match what your NotificationsPage expects
  return {
    data: query.data ? { pages: [query.data] } : undefined,
    fetchNextPage: () => {},
    hasNextPage: false,
    isFetchingNextPage: false,
    isLoading: query.isLoading,
    isError: query.isError,
  };
}