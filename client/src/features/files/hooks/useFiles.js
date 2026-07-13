import { useQuery } from '@tanstack/react-query'
import { getFilesForConversation } from '../api/files'

export function useFiles(conversationId) {
  return useQuery({
    queryKey: ['files', conversationId],
    queryFn: () => getFilesForConversation(conversationId),
    enabled: !!conversationId,
  })
}