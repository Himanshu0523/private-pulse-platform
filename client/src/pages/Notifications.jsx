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
    <div className="max-w-2xl mx-auto py-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <Button 
          variant="outline" 
          onClick={() => markAllMutation.mutate()} 
          disabled={markAllMutation.isPending}
        >
          {markAllMutation.isPending ? 'Updating...' : 'Mark all read'}
        </Button>
      </div>
      
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {notifications.length > 0 ? (
          notifications.map((n) => (
            <NotificationItem key={n._id} notification={n} />
          ))
        ) : (
          <div className="p-6 text-center text-gray-500">
            No notifications yet.
          </div>
        )}

        {hasNextPage && (
          <div className="p-3 text-center border-t">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              aria-label="Load more notifications"
              className="text-primary-600 hover:underline text-sm font-medium"
            >
              {isFetchingNextPage ? 'Loading...' : 'Load more'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}