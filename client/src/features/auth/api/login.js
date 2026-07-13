import apiClient from '@/services/axios'

export const loginRequest = async (credentials) => {
  const { data } = await apiClient.post('/auth/login', credentials)
  return data // { accessToken, user }
}