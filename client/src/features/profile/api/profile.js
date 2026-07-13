import apiClient from '@/services/axios'

// GET /users/me – already in auth store, but we can refetch
export const getMyProfile = async () => {
  const { data } = await apiClient.get('/users/me')
  return data.user
}

// GET /users/:id – public profile
export const getUserProfile = async (userId) => {
  const { data } = await apiClient.get(`/users/${userId}`)
  return data.user
}

// PUT /users/me – update displayName or bio
export const updateProfile = async (profileData) => {
  const { data } = await apiClient.put('/users/me', profileData)
  return data.user
}

// PUT /users/avatar – multipart
export const updateAvatar = async (file) => {
  const formData = new FormData()
  formData.append('avatar', file)
  const { data } = await apiClient.put('/users/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.avatar // backend returns { avatar, user }? According to spec: { avatar, user }
}