import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
})

// Migration guard: evict any stale 'callHistory' cache entry that was stored
// with the old `select`-transform shape ({ calls, hasMore } — no .pages array).
// Also evict any plain-query result that ended up under 'callHistory' from the
// old CallsHub useQuery({ queryKey: ['callHistory'] }) — that would collide
// with the infinite query and make .pages.length crash.
;(function evictStaleCaches() {
  const infiniteCache = queryClient.getQueryData(['callHistory'])
  if (infiniteCache != null && !Array.isArray(infiniteCache?.pages)) {
    queryClient.removeQueries({ queryKey: ['callHistory'] })
  }
})()