// client/src/features/calls/hooks/useCallHistory.js
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import apiClient from '@/services/axios';

const QUERY_KEY = ['callHistory'];

const fetchCalls = async ({ pageParam = 1 }) => {
  const { data } = await apiClient.get(`/calls/history?page=${pageParam}&limit=10`);
  // Normalise: backend returns { calls, pagination } — guard everything
  if (Array.isArray(data)) {
    return { calls: data, pagination: { page: pageParam, totalPages: 1 } };
  }
  return {
    calls: Array.isArray(data?.calls) ? data.calls : [],
    pagination: data?.pagination ?? { page: pageParam, totalPages: 1 },
  };
};

export function useCallHistory() {
  const queryClient = useQueryClient();

  // Synchronously evict any stale cache from the old `select`-transform era.
  // A valid infinite-query cache always has a `pages` array on the root object.
  // The old shape was { calls: [], hasMore: false } — no `pages` → crash.
  useMemo(() => {
    const cached = queryClient.getQueryData(QUERY_KEY);
    if (cached != null && !Array.isArray(cached?.pages)) {
      queryClient.removeQueries({ queryKey: QUERY_KEY });
    }
  }, [queryClient]);

  const query = useInfiniteQuery({
    queryKey: QUERY_KEY,
    queryFn: fetchCalls,
    initialPageParam: 1,
    // gcTime 0: don't persist this query in cache after unmount
    // so stale results never survive a navigation cycle
    gcTime: 0,
    getNextPageParam: (lastPage) => {
      const page = lastPage?.pagination?.page ?? 1;
      const totalPages = lastPage?.pagination?.totalPages ?? 1;
      return page < totalPages ? page + 1 : undefined;
    },
  });

  // Derive flat calls list outside of `select` so TanStack's internal
  // pages/pageParams shape stays untouched.
  const calls = query.data?.pages?.flatMap((p) => p.calls ?? []) ?? [];

  return { ...query, calls };
}