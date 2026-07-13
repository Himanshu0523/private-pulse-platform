import { useAuthStore } from '@/store/authStore'

export default function MessageBubble({ message }) {
  const user = useAuthStore((s) => s.user)
  const isOwn = message.sender === user?._id

  if (message.isDeleted) return <div className="text-gray-400 italic">Message deleted</div>

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[70%] rounded-lg px-4 py-2 ${
          isOwn
            ? 'bg-primary-500 text-white'
            : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
        }`}
      >
        <p>{message.content}</p>
        {message.reactions?.length > 0 && (
          <div className="flex gap-1 mt-1">
            {message.reactions.map((r, i) => (
              <span key={i} className="text-xs">{r.emoji}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}