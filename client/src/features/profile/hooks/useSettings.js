import { useQuery } from '@tanstack/react-query'
import apiClient from '@/services/axios'

const fetchSettings = async () => {
  const { data } = await apiClient.get('/users/me') // we could have a /settings endpoint, but we get it from me
  return data.user.settings
}

export function useSettings() {
  return useQuery({
    queryKey: ['userSettings'],
    queryFn: fetchSettings,
  })
}