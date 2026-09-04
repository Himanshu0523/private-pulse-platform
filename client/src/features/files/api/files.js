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

// Helper URLs & API calls for preview & download
export const fetchFilePreviewUrl = async (fileId) => {
  const { data } = await apiClient.get(`/files/${fileId}/preview-url`)
  return data.previewUrl
}

export const fetchFileDownloadUrl = async (fileId) => {
  const { data } = await apiClient.get(`/files/${fileId}/download-url`)
  return data.downloadUrl
}

export const getFilePreviewUrl = (fileId) =>
  `${apiClient.defaults.baseURL || '/api'}/files/${fileId}/preview-url`

export const getFileDownloadUrl = (fileId) =>
  `${apiClient.defaults.baseURL || '/api'}/files/${fileId}/download-url`