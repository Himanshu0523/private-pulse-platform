import { useAuthStore } from '@/store/authStore';
import { useConversations } from '@/features/chat/hooks/useConversations';
import { useFriends } from '@/features/friends/hooks/useFriends';
import { useNotificationStore } from '@/features/notifications/store/notificationStore';
import { Card } from '@/components/ui/Card';
import { Link } from 'react-router-dom';
import { MessageSquare, Users, Bell, Phone } from 'lucide-react';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data: conversations } = useConversations();
  const { data: friends } = useFriends();
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const recentConversations = conversations?.slice(0, 5);
  const onlineFriends = friends?.filter((f) => f.status === 'online') || [];

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <h1 className="text-2xl font-bold text-text sm:text-3xl">
        Welcome back, {user?.displayName}
      </h1>

      {/* Stats Grid – each Card is theme‑aware via tokens */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-4 border-border/50 bg-surface/80 backdrop-blur-sm shadow-sm">
          <MessageSquare className="h-8 w-8 text-primary" />
          <div>
            <p className="text-2xl font-bold text-text">
              {conversations?.length || 0}
            </p>
            <p className="text-sm text-muted">Conversations</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 border-border/50 bg-surface/80 backdrop-blur-sm shadow-sm">
          <Users className="h-8 w-8 text-emerald-500" />
          <div>
            <p className="text-2xl font-bold text-text">{friends?.length || 0}</p>
            <p className="text-sm text-muted">Friends</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 border-border/50 bg-surface/80 backdrop-blur-sm shadow-sm">
          <Bell className="h-8 w-8 text-amber-500" />
          <div>
            <p className="text-2xl font-bold text-text">{unreadCount}</p>
            <p className="text-sm text-muted">Unread Notifications</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 border-border/50 bg-surface/80 backdrop-blur-sm shadow-sm">
          <Phone className="h-8 w-8 text-rose-500" />
          <div>
            <p className="text-2xl font-bold text-text">0</p>
            <p className="text-sm text-muted">Calls</p>
          </div>
        </Card>
      </div>

      {/* Recent Conversations & Online Friends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Conversations */}
        <Card className="border-border/50 bg-surface/80 p-6 backdrop-blur-sm shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-text">Recent Conversations</h2>
          {recentConversations?.length === 0 && (
            <p className="text-muted">No conversations yet.</p>
          )}
          <div className="space-y-1">
            {recentConversations?.map((conv) => (
              <Link
                key={conv._id}
                to={`/chat/${conv._id}`}
                className="flex items-center justify-between rounded-lg px-3 py-2 transition-colors hover:bg-surface2"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                    {conv.isGroup
                      ? 'G'
                      : conv.participants?.[0]?.displayName?.charAt(0) || '?'}
                  </div>
                  <span className="text-text">
                    {conv.isGroup ? conv.groupName : conv.participants?.[0]?.displayName}
                  </span>
                </div>
                {conv.lastMessageAt && (
                  <span className="text-xs text-muted">
                    {new Date(conv.lastMessageAt).toLocaleDateString()}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </Card>

        {/* Online Friends */}
        <Card className="border-border/50 bg-surface/80 p-6 backdrop-blur-sm shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-text">Online Friends</h2>
          {onlineFriends.length === 0 && (
            <p className="text-muted">No friends online.</p>
          )}
          <div className="space-y-1">
            {onlineFriends.slice(0, 5).map((friend) => (
              <Link
                key={friend._id}
                to={`/users/${friend._id}`}
                className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-surface2"
              >
                <div className="relative">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                </div>
                <span className="text-text">{friend.displayName}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}