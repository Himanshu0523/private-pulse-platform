import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { searchUsers } from '../api/search'
import { useDebounce } from '@/hooks/useDebounce'

export function useSearchUsers(query) {
  const debouncedQuery = useDebounce(query, 300)

  return useQuery({
    queryKey: ['search-users', debouncedQuery],
    queryFn: () => searchUsers(debouncedQuery),
    enabled: debouncedQuery.length > 1,
  })
}