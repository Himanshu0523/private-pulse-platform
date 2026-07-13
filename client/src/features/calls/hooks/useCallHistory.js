import { useInfiniteQuery } from '@tanstack/react-query'
import { getCallHistory } from '../api/calls'

export function useCallHistory() {
  return useInfiniteQuery({
    queryKey: ['callHistory'],
    queryFn: ({ pageParam = 1 }) => getCallHistory(pageParam),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination
      return page < totalPages ? page + 1 : undefined
    },
  })
}