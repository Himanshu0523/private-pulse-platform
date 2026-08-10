import { useRef, useEffect } from 'react';
import ReplyItem from './ReplyItem';

export default function ReplyList({
  replies,
  isLoading,
  isFetchingNextPage,
  fetchNextPage,
  hasNextPage,
}) {
  const containerRef = useRef(null);

  // Infinite scroll: load more when scrolling to top (since we show newest first? but careful)
  // Actually we'll keep chronological order (oldest first) and auto-scroll to bottom on new replies.
  // Let's implement infinite scroll loading older messages when scrolling to top.
  useEffect(() => {
    const handleScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      if (el.scrollTop === 0 && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    };
    const el = containerRef.current;
    el?.addEventListener('scroll', handleScroll);
    return () => el?.removeEventListener('scroll', handleScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Scroll to bottom on initial load or when new replies arrive (if user is near bottom)
  const bottomRef = useRef(null);
  useEffect(() => {
    if (bottomRef.current && replies?.length) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [replies?.length]);

  if (isLoading) {
    return (
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse flex gap-3">
            <div className="w-8 h-8 bg-gray-200 dark:bg-gray-600 rounded-full"></div>
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-24"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-3/4"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!replies || replies.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">
        No replies yet. Start the conversation!
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-4 py-2 space-y-4 scrollbar-thin"
    >
      {isFetchingNextPage && (
        <div className="text-center text-xs text-gray-400 py-2">Loading older replies…</div>
      )}
      {/* Replies are already in chronological order (oldest first) */}
      {replies.map((reply, index) => (
        <ReplyItem key={reply._id || reply.id || index} reply={reply} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}