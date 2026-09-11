import { useAuthStore } from '@/store/authStore';
import { useConversations } from '@/hooks/useConversations';
import { useFriends } from '@/features/friends/hooks/useFriends';
import { useNotificationStore } from '@/features/notifications/store/notificationStore';
import { Card } from '@/components/ui/Card';
import { Link } from 'react-router-dom';
import { MessageSquare, Users, Bell, Phone, UserPlus, ArrowRight } from 'lucide-react';
import WelcomeHeader from '@/components/common/WelcomeHeader';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data: conversations } = useConversations();
  const { data: friends } = useFriends();
  const unreadCount = useNotificationStore((s) => s.unreadCount);




  const recentConversations = conversations?.slice(0, 5) || [];
  const onlineFriends = friends?.filter((f) => f.status === 'online') || [];


  return (
    <div className="space-y-8 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 pb-10 w-full">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-text sm:text-3xl tracking-tight">
            <WelcomeHeader user={user} />
          </h1>
          <p className="text-sm text-muted mt-1">Here is a summary of your workspace activity and connections.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/friends"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl bg-surface2 text-text hover:bg-surface3 border border-border/60 transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4 text-emerald-500" />
            Add Friends
          </Link>
        </div>
      </div>

      {/* Stats Grid – Uniform heights & structured alignment */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-4 p-5 sm:p-6 border border-border/60 bg-surface/80 hover:bg-surface hover:border-indigo-500/30 transition-all duration-200 shadow-sm rounded-2xl h-full group hover:shadow-md hover:-translate-y-0.5">
          <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-500 shrink-0 group-hover:scale-105 transition-transform">
            <MessageSquare className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              {conversations?.length || 0}
            </p>
            <p className="text-xs sm:text-sm text-muted font-medium truncate">Conversations</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 sm:p-6 border border-border/60 bg-surface/80 hover:bg-surface hover:border-emerald-500/30 transition-all duration-200 shadow-sm rounded-2xl h-full group hover:shadow-md hover:-translate-y-0.5">
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-500 shrink-0 group-hover:scale-105 transition-transform">
            <Users className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">{friends?.length || 0}</p>
            <p className="text-xs sm:text-sm text-muted font-medium truncate">Friends</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 sm:p-6 border border-border/60 bg-surface/80 hover:bg-surface hover:border-amber-500/30 transition-all duration-200 shadow-sm rounded-2xl h-full group hover:shadow-md hover:-translate-y-0.5">
          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-500 shrink-0 group-hover:scale-105 transition-transform">
            <Bell className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">{unreadCount}</p>
            <p className="text-xs sm:text-sm text-muted font-medium truncate">Unread Notifications</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5 sm:p-6 border border-border/60 bg-surface/80 hover:bg-surface hover:border-rose-500/30 transition-all duration-200 shadow-sm rounded-2xl h-full group hover:shadow-md hover:-translate-y-0.5">
          <div className="p-3.5 rounded-2xl bg-rose-500/10 text-rose-500 shrink-0 group-hover:scale-105 transition-transform">
            <Phone className="h-6 w-6 sm:h-7 sm:w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">0</p>
            <p className="text-xs sm:text-sm text-muted font-medium truncate">Active Calls</p>
          </div>
        </Card>
      </div>

      {/* Recent Conversations & Online Friends Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Conversations */}
        <Card className="border border-border/60 bg-surface/80 p-5 sm:p-6 backdrop-blur-sm shadow-sm rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-text flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-indigo-500" />
                Recent Conversations
              </h2>
              {recentConversations.length > 0 && (
                <Link to="/friends" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {recentConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center px-4 rounded-xl border border-dashed border-border/60 bg-surface2/30">
                <div className="p-3 rounded-full bg-indigo-500/10 text-indigo-500 mb-3">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-text mb-1">No conversations yet</p>
                <p className="text-xs text-muted mb-4 max-w-xs">Start a direct chat with your friends or create a workspace channel.</p>
                <Link
                  to="/friends"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-xl bg-primary text-white hover:bg-primary/90 shadow-sm transition-all hover:scale-[1.02]"
                >
                  <MessageSquare className="w-4 h-4" />
                  Start a Chat
                </Link>
              </div>
            ) : (
              <div className="space-y-1.5">
                {recentConversations.map((conv) => (
                  <Link
                    key={conv._id}
                    to={`/chat/${conv._id}`}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2.5 transition-colors hover:bg-surface2/80 border border-transparent hover:border-border/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                        {conv.isGroup
                          ? 'G'
                          : conv.participants?.[0]?.displayName?.charAt(0) || '?'}
                      </div>
                      <span className="text-sm font-medium text-text truncate">
                        {conv.isGroup ? conv.groupName : conv.participants?.[0]?.displayName}
                      </span>
                    </div>
                    {conv.lastMessageAt && (
                      <span className="text-xs text-muted shrink-0">
                        {new Date(conv.lastMessageAt).toLocaleDateString()}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Online Friends */}
        <Card className="border border-border/60 bg-surface/80 p-5 sm:p-6 backdrop-blur-sm shadow-sm rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-text flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-500" />
                Online Friends
              </h2>
              {friends?.length > 0 && (
                <Link to="/friends" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
                  Manage friends <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {onlineFriends.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center px-4 rounded-xl border border-dashed border-border/60 bg-surface2/30">
                <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-500 mb-3">
                  <UserPlus className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-text mb-1">No friends online right now</p>
                <p className="text-xs text-muted mb-4 max-w-xs">Connect with others or send friend requests to start chatting.</p>
                <Link
                  to="/friends"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition-all hover:scale-[1.02]"
                >
                  <UserPlus className="w-4 h-4" />
                  Find & Add Friends
                </Link>
              </div>
            ) : (
              <div className="space-y-1.5">
                {onlineFriends.slice(0, 5).map((friend) => (
                  <Link
                    key={friend._id}
                    to={`/users/${friend._id}`}
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors hover:bg-surface2/80 border border-transparent hover:border-border/50"
                  >
                    <div className="relative flex items-center justify-center">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-sm font-semibold text-emerald-500">
                        {friend.displayName?.charAt(0) || '?'}
                      </div>
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface" />
                    </div>
                    <span className="text-sm font-medium text-text truncate">{friend.displayName}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}