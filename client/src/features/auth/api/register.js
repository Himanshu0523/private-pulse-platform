import apiClient from '@/services/axios'

export const registerRequest = async (userData) => {
  const { data } = await apiClient.post('/auth/register', userData)
  return data
}