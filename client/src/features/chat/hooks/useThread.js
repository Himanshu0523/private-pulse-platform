import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getThread, createReply, markRead, getThreadInfo } from '../api/threadApi';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';

export function useThread(threadId) {
  const queryClient = useQueryClient();
  const socket = useSocket();
  const currentUserId = useAuthStore((s) => s.user?._id || s.user?.id);

  // ─── 1. Thread info (root message metadata) ──────────────────
  const threadInfoQuery = useQuery({
    queryKey: ['threadInfo', threadId],
    queryFn: () => getThreadInfo(threadId),
    enabled: !!threadId,
    staleTime: 30_000,
  });

  // ─── 2. Paginated replies ────────────────────────────────────
  const repliesQuery = useInfiniteQuery({
    queryKey: ['threadReplies', threadId],
    queryFn: ({ pageParam }) => getThread(threadId, { before: pageParam }),
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
    enabled: !!threadId,
    select: (data) => data.pages.flatMap(page => page.replies).reverse(), // newest first if needed
  });

  // ─── 3. Send reply mutation (with optimistic update) ─────────
  const sendReplyMutation = useMutation({
    mutationFn: (data) => createReply(threadId, data),
    onMutate: async (newReply) => {
      // Cancel outgoing queries so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['threadReplies', threadId] });
      // Snapshot previous replies
      const previousReplies = queryClient.getQueryData(['threadReplies', threadId]);
      // Optimistically add the reply
      queryClient.setQueryData(['threadReplies', threadId], (old) => {
        if (!old) return { pages: [{ replies: [newReply], hasMore: false, nextCursor: null }], pageParams: [undefined] };
        const newPages = old.pages.map((page, idx) => {
          if (idx === 0) {
            return { ...page, replies: [newReply, ...page.replies] }; // prepend
          }
          return page;
        });
        return { ...old, pages: newPages };
      });
      return { previousReplies };
    },
    onError: (err, newReply, context) => {
      // Roll back on error
      if (context?.previousReplies) {
        queryClient.setQueryData(['threadReplies', threadId], context.previousReplies);
      }
    },
    onSettled: () => {
      // Refetch after mutation to be safe
      queryClient.invalidateQueries({ queryKey: ['threadReplies', threadId] });
      queryClient.invalidateQueries({ queryKey: ['threadInfo', threadId] });
    },
  });

  // ─── 4. Mark thread as read ──────────────────────────────────
  const markReadMutation = useMutation({
    mutationFn: () => markRead(threadId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['threadReplies', threadId] });
      queryClient.invalidateQueries({ queryKey: ['threadInfo', threadId] });
    },
  });

  // ─── 5. Unread count (derived from replies vs readBy) ────────
  const unreadCount = repliesQuery.data
    ? repliesQuery.data.filter(
        (reply) => !reply.readBy?.some((r) => String(r.user) === String(currentUserId))
      ).length
    : 0;

  return {
    threadInfo: threadInfoQuery.data,
    isThreadInfoLoading: threadInfoQuery.isLoading,
    replies: repliesQuery.data,
    isLoadingReplies: repliesQuery.isLoading,
    isFetchingNextPage: repliesQuery.isFetchingNextPage,
    fetchNextPage: repliesQuery.fetchNextPage,
    hasNextPage: repliesQuery.hasNextPage,
    sendReply: sendReplyMutation.mutate,
    isSending: sendReplyMutation.isLoading,
    markAsRead: markReadMutation.mutate,
    unreadCount,
  };
}