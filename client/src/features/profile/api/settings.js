import apiClient from '@/services/axios'

// PATCH /users/settings – update settings object
export const updateSettings = async (settings) => {
  const { data } = await apiClient.patch('/users/settings', { settings })
  return data.settings
}