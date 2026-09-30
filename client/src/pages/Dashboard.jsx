import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useConversations } from '@/hooks/useConversations';
import { useFriends } from '@/features/friends/hooks/useFriends';
import WelcomeHeader from '@/components/common/WelcomeHeader';
import {
  QuickStats,
  QuickActionsGrid,
  RecentConversationsList,
  ActiveFriendsWidget,
  WorkspaceOverviewCard,
} from '@/features/dashboard';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const fetchWorkspaces = useWorkspaceStore((s) => s.fetchWorkspaces);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const fetchUnreadCount = useNotificationStore((s) => s.fetchUnreadCount);

  const { data: conversations } = useConversations();
  const { data: friends } = useFriends();

  useEffect(() => {
    fetchWorkspaces();
    fetchUnreadCount();
  }, [fetchWorkspaces, fetchUnreadCount]);

  const onlineFriends = friends?.filter((f) => f.status === 'online') || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 pb-12 w-full animate-fadeInUp">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--pulse-border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--pulse-text-primary)] tracking-tight">
            <WelcomeHeader user={user} />
          </h1>
          <p className="text-sm text-[var(--pulse-text-secondary)] mt-1">
            Here is what is happening in your workspace right now.
          </p>
        </div>
      </div>

      {/* Workspace Context Card */}
      <WorkspaceOverviewCard />

      {/* Quick Stats Grid */}
      <QuickStats
        conversationCount={conversations?.length || 0}
        friendCount={friends?.length || 0}
        onlineCount={onlineFriends.length}
        unreadCount={unreadCount || 0}
        activeCallCount={0}
      />

      {/* Quick Launch Actions */}
      <QuickActionsGrid />

      {/* Primary Split: Recent Conversations & Online Friends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentConversationsList conversations={conversations || []} />
        <ActiveFriendsWidget friends={friends || []} onlineFriends={onlineFriends} />
      </div>
    </div>
  );
}