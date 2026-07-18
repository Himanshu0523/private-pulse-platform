import { useCallback } from 'react'
import { useSocket } from '@/hooks/useSocket'

export function useWhiteboard(roomId) {
  const socket = useSocket()

  const sendDraw = useCallback((action) => {
    socket?.emit('draw', { roomId, action })
  }, [roomId, socket])

  const sendUndo = useCallback(() => {
    socket?.emit('undo', { roomId })
  }, [roomId, socket])

  const sendRedo = useCallback(() => {
    socket?.emit('redo', { roomId })
  }, [roomId, socket])

  const sendClear = useCallback(() => {
    socket?.emit('clear', { roomId })
  }, [roomId, socket])

  return { sendDraw, sendUndo, sendRedo, sendClear }
}