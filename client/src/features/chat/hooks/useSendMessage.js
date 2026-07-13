import { getSocket } from '@/services/socket'
import { sendMessageHTTP } from '../api/messages'
import { useToast } from '@/context/ToastContext'

export function useSendMessage(conversationId) {
  const { showToast } = useToast()

  const sendMessage = async (content, replyTo = null) => {
    const socket = getSocket()
    if (socket?.connected) {
      socket.emit('sendMessage', { conversationId, content, replyTo }, (ack) => {
        if (ack?.error) showToast(ack.error, 'error')
      })
    } else {
      try {
        await sendMessageHTTP({ conversationId, content, replyTo })
      } catch (err) {
        showToast('Failed to send message', 'error')
      }
    }
  }
  return sendMessage
}