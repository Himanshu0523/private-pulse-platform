import apiClient from '@/services/axios'

export const getCallHistory = async (page = 1, limit = 20) => {
  const { data } = await apiClient.get('/calls/history', { params: { page, limit } })
  return data
}

export const getCallDetails = async (callId) => {
  const { data } = await apiClient.get(`/calls/${callId}`)
  return data.call
}