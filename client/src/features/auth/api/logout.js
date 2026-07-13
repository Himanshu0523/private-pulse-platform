import apiClient from '@/services/axios'

export const logoutRequest = async () => {
  const { data } = await apiClient.post('/auth/logout')
  return data // { success }
}