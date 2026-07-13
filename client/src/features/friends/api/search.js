import apiClient from '@/services/axios'

export const searchUsers = async (query, page = 1, limit = 20) => {
  const { data } = await apiClient.get('/users/search', { params: { q: query, page, limit } })
  return data
}