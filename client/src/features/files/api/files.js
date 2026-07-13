import apiClient from '@/services/axios'

// Upload file – backend expects query params conversationId & socketId
export const uploadFile = ({ file, conversationId, socketId, onProgress }) => {
  const formData = new FormData()
  formData.append('file', file)

  return apiClient.post('/files/upload', formData, {
    params: { conversationId, socketId },
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        onProgress(percent)
      }
    },
  })
}

// List files in a conversation
export const getFilesForConversation = async (conversationId) => {
  const { data } = await apiClient.get(`/files/conversation/${conversationId}`)
  return data.files   // Array of file metadata objects
}

// Delete a file (only uploader)
export const deleteFile = async (fileId) => {
  const { data } = await apiClient.delete(`/files/${fileId}`)
  return data
}

// Helper URLs for preview & download
export const getFilePreviewUrl = (fileId) =>
  `${apiClient.defaults.baseURL}/files/${fileId}/preview`

export const getFileDownloadUrl = (fileId) =>
  `${apiClient.defaults.baseURL}/files/${fileId}/download`