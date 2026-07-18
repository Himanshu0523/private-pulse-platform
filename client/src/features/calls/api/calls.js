// client/src/features/calls/api/call.api.js
import apiClient from '@/services/axios'

export const getCallHistory = async (page = 1, limit = 20) => {
  try {
    const { data } = await apiClient.get('/calls/history', { params: { page, limit } })
    // return {
    //   calls: data?.calls || [],
    //   pagination: data?.pagination || { page, totalPages: 1 }
    // }
    return data;
  } catch (error) {
    console.error("Failed to fetch call history:", error)
    throw error
  }
}

export const getCallDetails = async (callId) => {
  try {
    const { data } = await apiClient.get(`/calls/${callId}`)
    return data.call
  } catch (error) {
    console.error(`Failed to fetch details for call ${callId}:`, error)
    throw error
  }
}