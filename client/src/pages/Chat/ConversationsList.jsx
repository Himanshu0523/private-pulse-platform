import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useConversations } from '@/features/chat/hooks/useConversations'
import { getSocket } from '@/services/socket'
import { useAuthStore } from '@/store/authStore'
import { Card } from '@/components/ui/Card'

export default function ConversationsListPage() {
  const navigate = useNavigate()
  const { data: conversations, isLoading } = useConversations()
  const user = useAuthStore((s) => s.user)

  // Join all conversation rooms on mount (so we receive new message updates)
  useEffect(() => {
    const socket = getSocket()
    if (!socket || !conversations) return
    conversations.forEach((c) => {
      socket.emit('join-chat', { conversationId: c._id })
    })
    return () => {
      conversations?.forEach((c) => {
        socket.emit('leave-chat', { conversationId: c._id })
      })
    }
  }, [conversations])

  if (isLoading) return <div className="p-6">Loading conversations...</div>

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Chats</h1>
      {conversations?.length === 0 ? (
        <p className="text-gray-500">No conversations yet.</p>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            // Find other participant(s) name for 1‑to‑1 or group name
            const otherParticipants = conv.participants.filter(
              (p) => p._id !== user?._id
            )
            const displayName = conv.isGroup
              ? conv.groupName
              : otherParticipants[0]?.displayName || 'Unknown User'

            const lastMessagePreview = conv.lastMessage
              ? conv.lastMessage.content?.slice(0, 50)
              : 'No messages yet'

            return (
              <Card
                key={conv._id}
                className="cursor-pointer hover:shadow-md transition"
                onClick={() => navigate(`/chat/${conv._id}`)}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold">{displayName}</h3>
                    <p className="text-sm text-gray-500">{lastMessagePreview}</p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="bg-primary-600 text-white text-xs rounded-full px-2 py-1">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}