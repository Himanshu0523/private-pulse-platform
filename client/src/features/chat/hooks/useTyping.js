import { useRef, useCallback } from 'react'
import { getSocket } from '@/services/socket'

export function useTyping(conversationId) {
  const timeoutRef = useRef()

  const emitTyping = useCallback(() => {
    const socket = getSocket()
    if (!socket) return
    socket.emit('typing', { conversationId })
    clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      socket.emit('stopTyping', { conversationId })
    }, 2000)
  }, [conversationId])

  return emitTyping
}