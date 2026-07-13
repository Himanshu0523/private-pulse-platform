export default function TypingIndicator({ userId }) {
  return (
    <div className="px-4 py-1 text-xs text-gray-500 italic">
      User {userId} is typing...
    </div>
  )
}