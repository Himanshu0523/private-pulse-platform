import apiClient from '@/services/axios'

export const refreshRequest = async () => {
  const { data } = await apiClient.post('/auth/refresh')
  return data   // { accessToken }
}