import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { getSocket } from '@/services/socket'
import { useMessages } from '@/features/chat/hooks/useMessages'
import { useChatSocket } from '@/features/chat/hooks/useChatSocket'
import { useChatStore } from '@/features/chat/store/chatStore'
import MessageBubble from '@/features/chat/components/MessageBubble'
import SendMessageForm from '@/features/chat/components/SendMessageForm'
import TypingIndicator from '@/features/chat/components/TypingIndicator'

export default function DirectChatPage() {
  const { conversationId } = useParams()
  const setActiveConversation = useChatStore((s) => s.setActiveConversation)

  useEffect(() => {
    setActiveConversation(conversationId)
    getSocket()?.emit('join-chat', { conversationId })
    return () => getSocket()?.emit('leave-chat', { conversationId })
  }, [conversationId, setActiveConversation])

  useChatSocket()
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = useMessages(conversationId)
  const messages = useChatStore((s) => s.messages)
  const typingUsers = useChatStore((s) => s.typingUsers)

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {hasNextPage && (
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="text-sm text-primary-600 hover:underline mb-2"
          >
            Load older messages
          </button>
        )}
        {messages.map((msg) => (
          <MessageBubble key={msg._id} message={msg} />
        ))}
      </div>
      <SendMessageForm conversationId={conversationId} />
      {Object.entries(typingUsers).map(([userId, convId]) =>
        convId === conversationId ? <TypingIndicator key={userId} userId={userId} /> : null
      )}
    </div>
  )
}