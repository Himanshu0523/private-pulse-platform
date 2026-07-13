import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { uploadFile } from '../api/files'
import { getSocket } from '@/services/socket'
import { useToast } from '@/context/ToastContext'

export function useUploadFile(conversationId) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  const [progress, setProgress] = useState(0)
  const socket = getSocket()

  const mutation = useMutation({
    mutationFn: (file) => {
      setProgress(0)
      // Listen for socket progress updates as well
      const progressHandler = (data) => {
        if (data.uploaded !== undefined) {
          const percent = Math.round((data.uploaded * 100) / (data.total || 1))
          setProgress(percent)
          if (data.done) setProgress(100)
        }
      }
      socket?.on('file-upload-progress', progressHandler)

      return uploadFile({
        file,
        conversationId,
        socketId: socket?.id,
        onProgress: (p) => setProgress(p),
      }).finally(() => {
        socket?.off('file-upload-progress', progressHandler)
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['files', conversationId])
      showToast('File uploaded successfully')
      setProgress(0)
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Upload failed', 'error')
      setProgress(0)
    },
  })

  return { ...mutation, progress }
}