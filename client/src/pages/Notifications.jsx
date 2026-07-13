import { useNotifications } from '@/features/notifications/hooks/useNotifications'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { markAllAsRead } from '@/features/notifications/api/notifications'
import NotificationItem from '@/features/notifications/components/NotificationItem'
import { Button } from '@/components/ui/Button'
import { useNotificationStore } from '@/features/notifications/store/notificationStore'

export default function NotificationsPage() {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useNotifications()
  const queryClient = useQueryClient()
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)

  const markAllMutation = useMutation({
    mutationFn: markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications'])
      setUnreadCount(0)
    },
  })

  if (isLoading) return <div className="p-4">Loading notifications...</div>

  return (
    <div className="max-w-2xl mx-auto py-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <Button variant="outline" onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}>
          Mark all read
        </Button>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        {data?.pages.map((page) =>
          page.notifications.map((notification) => (
            <NotificationItem key={notification._id} notification={notification} />
          ))
        )}
        {hasNextPage && (
          <div className="p-3 text-center">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="text-primary-600 hover:underline text-sm"
            >
              Load more
            </button>
          </div>
        )}
        {!data?.pages?.[0]?.notifications?.length && (
          <div className="p-6 text-center text-gray-500">No notifications yet.</div>
        )}
      </div>
    </div>
  )
}