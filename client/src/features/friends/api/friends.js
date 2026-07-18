import apiClient from '@/services/axios'

export const getFriends = async () => {
  const { data } = await apiClient.get('/friends')
  return data.friends ?? []
}

export const getFriendRequests = async () => {
  const { data } = await apiClient.get('/friends/requests')
  return data.requests ?? []
}

export const getSentRequests = async () => {
  const { data } = await apiClient.get('/friends/sent')
  return data.requests ?? []
}

export const sendFriendRequest = async (recipientId) => {
  const { data } = await apiClient.post('/friends/request', { recipientId })
  return data
}

export const acceptRequest = async (requestId) => {
  const { data } = await apiClient.post('/friends/accept', { requestId })
  return data
}

export const rejectRequest = async (requestId) => {
  const { data } = await apiClient.post('/friends/reject', { requestId })
  return data
}

export const cancelRequest = async (requestId) => {
  const { data } = await apiClient.post('/friends/cancel', { requestId })
  return data
}

export const removeFriend = async (friendId) => {
  const { data } = await apiClient.delete('/friends/remove', { data: { friendId } })
  return data
}

export const blockUser = async (userId) => {
  const { data } = await apiClient.post('/friends/block', { userId })
  return data
}

export const getBlockedUsers = async () => {
  const { data } = await apiClient.get('/friends/blocked')
  return data.blockedUsers ?? []
}

export const unblockUser = async (userId) => {
  const { data } = await apiClient.post('/friends/unblock', { userId })
  return data
}

export const getRecommendations = async () => {
  const { data } = await apiClient.get('/friends/recommendations')
  return data.recommendations ?? []
}