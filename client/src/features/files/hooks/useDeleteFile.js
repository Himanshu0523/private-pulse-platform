import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFile } from '../api/files'
import { useToast } from '@/context/ToastContext'

export function useDeleteFile(conversationId) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: deleteFile,
    onSuccess: () => {
      queryClient.invalidateQueries(['files', conversationId])
      showToast('File deleted')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Delete failed', 'error')
    },
  })
}