import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { markAllAsRead } from '@/features/notifications/api/notifications';
import NotificationItem from '@/features/notifications/components/NotificationItem';
import { Button } from '@/components/ui/Button';
import { useNotificationStore } from '@/features/notifications/store/notificationStore';
import Spinner from '@/components/ui/Spinner';

export default function NotificationsPage() {
  const { 
    data, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage, 
    isLoading, 
    isError 
  } = useNotifications();
  
  const queryClient = useQueryClient();
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  const markAllMutation = useMutation({
    mutationFn: markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
      setUnreadCount(0);
    },
    onError: (error) => {
      console.error("Failed to mark all as read:", error);
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 text-center text-red-500">
        Error loading notifications. Please try again later.
      </div>
    );
  }

  // Flatten pages safely
  const notifications = data?.pages.flatMap((page) => page?.notifications ?? []) ?? [];

  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--pulse-text)]">Activity</h1>
          <p className="text-xs text-[var(--pulse-text-secondary)] mt-0.5">Mentions, replies, and things that need your attention</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => markAllMutation.mutate()} 
          disabled={markAllMutation.isPending}
          className="rounded-[10px] border border-[var(--pulse-border)] bg-[var(--pulse-surface)] text-xs text-[var(--pulse-text-secondary)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text)] cursor-pointer"
        >
          {markAllMutation.isPending ? 'Updating...' : 'Mark all read'}
        </Button>
      </div>
      
      <div className="bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-[14px] shadow-xs overflow-hidden">
        {notifications.length > 0 ? (
          notifications.map((n) => (
            <NotificationItem key={n._id} notification={n} />
          ))
        ) : (
          <div className="p-10 text-center space-y-2">
            <div className="text-4xl mb-3">🎉</div>
            <p className="font-semibold text-[var(--pulse-text)]">You are all caught up!</p>
            <p className="text-xs text-[var(--pulse-text-secondary)]">
              No new activity. Notifications from your workspace will show up here.
            </p>
          </div>
        )}

        {hasNextPage && (
          <div className="p-3 text-center border-t border-[var(--pulse-border-subtle)]">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              aria-label="Load more notifications"
              className="text-[var(--pulse-primary-hover)] hover:underline text-xs font-medium cursor-pointer"
            >
              {isFetchingNextPage ? 'Loading...' : 'Show earlier'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}