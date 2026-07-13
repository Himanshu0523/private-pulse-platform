import { useEffect } from 'react'
import { getSocket } from '@/services/socket'
import { useChatStore } from '../store/chatStore'

export function useChatSocket() {
  const addMessage = useChatStore((s) => s.addMessage)
  const setTyping = useChatStore((s) => s.setTyping)

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    socket.on('receiveMessage', (message) => {
      addMessage(message)
    })

    socket.on('messageEdited', ({ messageId, content, editedAt }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId
            ? { ...m, content, editHistory: [...(m.editHistory || []), { content: m.content, editedAt }] }
            : m
        ),
      }))
    })

    socket.on('messageDeleted', ({ messageId }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, isDeleted: true } : m
        ),
      }))
    })

    socket.on('reactionUpdated', ({ messageId, reactions }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, reactions } : m
        ),
      }))
    })

    socket.on('typing', ({ userId, conversationId }) => {
      setTyping(userId, conversationId, true)
      // Auto‑clear after 3 seconds
      setTimeout(() => setTyping(userId, conversationId, false), 3000)
    })
    socket.on('stopTyping', ({ userId, conversationId }) => {
      setTyping(userId, conversationId, false)
    })

    return () => {
      socket.off('receiveMessage')
      socket.off('messageEdited')
      socket.off('messageDeleted')
      socket.off('reactionUpdated')
      socket.off('typing')
      socket.off('stopTyping')
    }
  }, [addMessage, setTyping])
}