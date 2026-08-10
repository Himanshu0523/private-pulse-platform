import { useEffect } from 'react';
import { useThread } from '../hooks/useThread';
import { useThreadSocket } from '../hooks/useThreadSocket';
import ThreadHeader from './ThreadHeader';
import ParentMessagePreview from './ParentMessagePreview';
import ReplyList from './ReplyList';
import ReplyComposer from './ReplyComposer';

export default function ThreadPanel({ threadId, onClose, conversationId, recipientId }) {
  const {
    threadInfo,
    isThreadInfoLoading,
    replies,
    isLoadingReplies,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
    sendReply,
    isSending,
    markAsRead,
    unreadCount,
  } = useThread(threadId);

  const { sendTyping } = useThreadSocket(threadId, true);

  useEffect(() => {
    if (threadId) markAsRead();
  }, [threadId, markAsRead]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      <ThreadHeader threadInfo={threadInfo} isLoading={isThreadInfoLoading} onClose={onClose} />
      <ParentMessagePreview threadInfo={threadInfo} isLoading={isThreadInfoLoading} />
      <ReplyList
        replies={replies}
        isLoading={isLoadingReplies}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        hasNextPage={hasNextPage}
      />
      <ReplyComposer
        threadId={threadId}
        onSend={sendReply}
        isSending={isSending}
        onTyping={sendTyping}
        unreadCount={unreadCount}
        conversationId={conversationId}
        recipientId={recipientId} // pass for encryption later
      />
    </div>
  );
}