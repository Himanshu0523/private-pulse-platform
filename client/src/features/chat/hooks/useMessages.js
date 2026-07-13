import { useInfiniteQuery } from '@tanstack/react-query'
import { getMessages } from '../api/messages'
import { useChatStore } from '../store/chatStore'
import { useEffect } from 'react'

export function useMessages(conversationId) {
  const setMessages = useChatStore((s) => s.setMessages)

  const query = useInfiniteQuery({
    queryKey: ['messages', conversationId],
    queryFn: ({ pageParam = 1 }) => getMessages({ conversationId, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination
      return page < totalPages ? page + 1 : undefined
    },
    enabled: !!conversationId,
  })

  useEffect(() => {
    if (query.data) {
      const allMessages = query.data.pages.flatMap((p) => p.messages).reverse()
      setMessages(allMessages)
    }
  }, [query.data, setMessages])

  return query
}