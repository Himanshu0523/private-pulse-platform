export default function ThreadTypingIndicator({ typingUsers = [] }) {
  if (!typingUsers || typingUsers.length === 0) return null;

  return (
    <div className="px-4 py-1 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 animate-pulse">
      <span className="flex gap-1">
        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
      </span>
      <span>{typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...</span>
    </div>
  );
}
