import apiClient from '@/services/axios'

export const getConversations = async () => {
  const { data } = await apiClient.get('/conversations')
  return data.conversations
}

export const getOrCreate1to1 = async (userId) => {
  const { data } = await apiClient.post('/conversations', { userId })
  return data.conversation
}