import { useQuery } from '@tanstack/react-query'
import { getRecommendations } from '../api/friends' // adjust path if needed

export function useRecommendations() {
  return useQuery({
    queryKey: ['friend-recommendations'],
    queryFn: getRecommendations,
    staleTime: 5 * 60 * 1000, 
  })
}