import { useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/hooks/useSocket';
import { useChatStore } from '@/features/chat/store/chatStore';

export function useThreadSocket(threadId, enabled = true) {
  const socket = useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket || !enabled || !threadId) return;

    // Join the thread room
    socket.emit('thread:join', { threadId });

    // ─── Listen for new replies ─────────────────────────────
    const handleNewReply = (reply) => {
      // Update React Query cache for replies
      queryClient.setQueryData(['threadReplies', threadId], (old) => {
        if (!old) return { pages: [{ replies: [reply], hasMore: false, nextCursor: null }], pageParams: [undefined] };
        // Prepend the new reply to the first page
        const newPages = old.pages.map((page, idx) => {
          if (idx === 0) {
            return { ...page, replies: [reply, ...page.replies] };
          }
          return page;
        });
        return { ...old, pages: newPages };
      });

      // Update thread info (reply count) – optimistic update
      queryClient.setQueryData(['threadInfo', threadId], (oldInfo) => {
        if (!oldInfo) return oldInfo;
        return { ...oldInfo, replyCount: (oldInfo.replyCount || 0) + 1, lastReplyAt: reply.createdAt };
      });
    };

    // ─── Listen for thread reply count updates ──────────────
    const handleUpdateCount = ({ threadId: updatedThreadId, replyCount, lastReplyAt }) => {
      if (updatedThreadId === threadId) {
        queryClient.setQueryData(['threadInfo', threadId], (old) => {
          if (!old) return old;
          return { ...old, replyCount, lastReplyAt };
        });
      }
    };

    // ─── Typing indicator ───────────────────────────────────
    const handleTyping = ({ userId, displayName, isTyping }) => {
      if (useChatStore.getState().setTyping) {
        useChatStore.getState().setTyping(userId, threadId, isTyping);
      }
    };

    // ─── Read receipts ──────────────────────────────────────
    const handleReadUpdated = ({ userId }) => {
      queryClient.invalidateQueries({ queryKey: ['threadReplies', threadId] });
    };

    socket.on('thread:newReply', handleNewReply);
    socket.on('thread:updateCount', handleUpdateCount);
    socket.on('thread:typing', handleTyping);
    socket.on('thread:readUpdated', handleReadUpdated);

    // Cleanup
    return () => {
      socket.emit('thread:leave', { threadId });
      socket.off('thread:newReply', handleNewReply);
      socket.off('thread:updateCount', handleUpdateCount);
      socket.off('thread:typing', handleTyping);
      socket.off('thread:readUpdated', handleReadUpdated);
    };
  }, [socket, threadId, enabled, queryClient]);

  // Emit typing event
  const sendTyping = useCallback(
    (isTyping) => {
      if (socket && threadId) {
        socket.emit('thread:typing', { threadId, isTyping });
      }
    },
    [socket, threadId]
  );

  return { sendTyping };
}