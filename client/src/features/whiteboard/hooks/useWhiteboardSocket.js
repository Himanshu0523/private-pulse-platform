import { useEffect } from 'react'
import { useSocket } from '@/hooks/useSocket'
import { useWhiteboardStore } from '../store/whiteboardStore'

export function useWhiteboardSocket(roomId) {
  const socket = useSocket()
  const addAction = useWhiteboardStore((s) => s.addAction)
  const clearHistory = useWhiteboardStore((s) => s.clearHistory)

  useEffect(() => {
    if (!socket) return

    // Join the whiteboard room
    socket.emit('join-whiteboard', { roomId }, (response) => {
      if (response?.history) {
        // Replay existing drawing actions
        useWhiteboardStore.setState({ history: response.history })
      }
    })

    // Listen for new drawing actions
    socket.on('draw', ({ action }) => {
      addAction(action)
    })

    socket.on('undo', () => {
      // Simplistic: remove last action
      useWhiteboardStore.setState((state) => ({
        history: state.history.slice(0, -1),
      }))
    })

    socket.on('redo', () => {
      // Not implemented fully – would need a redo stack
    })

    socket.on('clear', () => {
      clearHistory()
    })

    return () => {
      socket.off('draw')
      socket.off('undo')
      socket.off('redo')
      socket.off('clear')
    }
  }, [roomId, socket, addAction, clearHistory])
}