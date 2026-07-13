import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getConversations } from '@/features/chat/api/conversations' // you may need a specific API to get one conversation
import { getSocket } from '@/services/socket'
import { useMessages } from '@/features/chat/hooks/useMessages'
import { useChatSocket } from '@/features/chat/hooks/useChatSocket'
import { useChatStore } from '@/features/chat/store/chatStore'
import MessageBubble from '@/features/chat/components/MessageBubble'
import SendMessageForm from '@/features/chat/components/SendMessageForm'
import TypingIndicator from '@/features/chat/components/TypingIndicator'
import GroupChatHeader from '@/features/chat/components/GroupChatHeader'

export default function GroupChatPage() {
  const { conversationId } = useParams()
  const setActiveConversation = useChatStore((s) => s.setActiveConversation)
  const setGroupInfo = useChatStore((s) => s.setGroupInfo)

  // fetch conversation details (you could have a dedicated endpoint, or filter from conversations list)
  const { data: conversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
  })
  const conversation = conversations?.find((c) => c._id === conversationId)

  useEffect(() => {
    if (conversation) setGroupInfo(conversation)
  }, [conversation, setGroupInfo])

  useEffect(() => {
    setActiveConversation(conversationId)
    getSocket()?.emit('join-chat', { conversationId })
    return () => getSocket()?.emit('leave-chat', { conversationId })
  }, [conversationId])

  useChatSocket()
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = useMessages(conversationId)
  const messages = useChatStore((s) => s.messages)
  const typingUsers = useChatStore((s) => s.typingUsers)

  return (
    <div className="flex flex-col h-full">
      {conversation && <GroupChatHeader conversation={conversation} />}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {hasNextPage && (
          <button onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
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