import apiClient from '@/services/axios'

export const getMessages = async ({ conversationId, page = 1, limit = 20 }) => {
  const { data } = await apiClient.get(`/messages/${conversationId}`, {
    params: { page, limit },
  })
  return data
}

export const sendMessageHTTP = async ({ conversationId, content, replyTo }) => {
  const { data } = await apiClient.post('/messages', { conversationId, content, replyTo })
  return data.message
}

export const toggleReaction = async ({ messageId, emoji }) => {
  const { data } = await apiClient.patch('/messages/reaction', { messageId, emoji })
  return data.reactions
}