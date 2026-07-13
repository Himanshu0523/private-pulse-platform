import { useState } from 'react'
import { useSendMessage } from '@/features/chat/hooks/useSendMessage'
import { useTyping } from '@/features/chat/hooks/useTyping'

export default function SendMessageForm({ conversationId }) {
  const [content, setContent] = useState('')
  const sendMessage = useSendMessage(conversationId)
  const handleTyping = useTyping(conversationId)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!content.trim()) return
    sendMessage(content)
    setContent('')
  }

  return (
    <form onSubmit={handleSubmit} className="border-t p-3 flex gap-2">
      <input
        type="text"
        value={content}
        onChange={(e) => {
          setContent(e.target.value)
          handleTyping()
        }}
        placeholder="Type a message..."
        className="flex-1 border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:border-gray-600"
      />
      <button
        type="submit"
        className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm hover:bg-primary-700"
      >
        Send
      </button>
    </form>
  )
}