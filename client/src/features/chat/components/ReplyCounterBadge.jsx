export default function ReplyCounterBadge({ replyCount, lastReplyAt, onClick }) {
  if (!replyCount || replyCount === 0) return null;

  const timeAgo = lastReplyAt ? `• ${timeAgoFormat(lastReplyAt)}` : '';
  
  return (
    <button
      onClick={onClick}
      className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-gradient-to-r from-indigo-500/15 to-purple-500/15 hover:from-indigo-500/25 hover:to-purple-500/25 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 transition-all transform hover:scale-[1.02] shadow-xs"
    >
      <span className="flex h-2 w-2 relative">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
      </span>
      <span>🧵 {replyCount} {replyCount === 1 ? 'reply' : 'replies'}</span>
      <span className="opacity-75 text-[11px] font-normal">{timeAgo}</span>
    </button>
  );
}

// Simple time-ago helper (you can use a library like date-fns or a custom one)
function timeAgoFormat(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}