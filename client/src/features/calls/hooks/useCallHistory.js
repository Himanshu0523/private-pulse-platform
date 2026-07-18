// client/src/hooks/useCallHistory.js
import { useInfiniteQuery } from '@tanstack/react-query';
import apiClient from '@/services/axios';

const fetchCalls = async ({ pageParam = 1 }) => {
  const { data } = await apiClient.get(`/calls/history?page=${pageParam}&limit=10`);
  // If backend returns just an array, wrap it into a pagination structure
  if (Array.isArray(data)) {
    return { calls: data, pagination: { page: pageParam, totalPages: 1 } };
  }
  return data;
};

export function useCallHistory() {
  return useInfiniteQuery({
    queryKey: ['callHistory'],
    queryFn: fetchCalls,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.pagination;
      if (!pagination) return undefined;
      const { page, totalPages } = pagination;
      return page < totalPages ? page + 1 : undefined;
    },
    select: (data) => ({
      calls: data.pages.flatMap((page) => page.calls || []),
      hasMore:
        data.pages.length > 0
          ? (data.pages[data.pages.length - 1]?.pagination?.page ?? 1) <
            (data.pages[data.pages.length - 1]?.pagination?.totalPages ?? 1)
          : false,
    }),
  });
}