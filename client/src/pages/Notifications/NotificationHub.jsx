import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { getNotifications, markAsRead, markAllAsRead } from '@/features/notifications/api/notifications';
import { useNotificationStore } from '@/features/notifications/store/notificationStore';
import Spinner from '@/components/ui/Spinner';
import {
  Bell,
  CheckCheck,
  Settings,
  Search,
  MessageSquare,
  Phone,
  UserPlus,
  AtSign,
  Filter,
  Clock,
  Sparkles,
  Inbox
} from 'lucide-react';

export default function NotificationHub() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const decrementUnread = useNotificationStore((s) => s.decrementUnread);

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unread' | 'chat' | 'calls' | 'friends'
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch notifications
  const { data, isLoading, isError } = useQuery({
    queryKey: ['notification_hub_data'],
    queryFn: () => getNotifications({ page: 1, limit: 50 }),
  });

  const notifications = data?.notifications || [];

  // Sync global unread store count with fetched notifications
  useEffect(() => {
    if (data?.notifications) {
      const count = data.notifications.filter((n) => !n.read).length;
      setUnreadCount(count);
    }
  }, [data?.notifications, setUnreadCount]);

  // Mutations
  const markReadMutation = useMutation({
    mutationFn: (id) => markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
      decrementUnread();
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
      setUnreadCount(0);
    },
  });

  // Category Helper
  const getNotificationCategory = (type) => {
    if (['new_message', 'mention', 'group_invite', 'thread_reply'].includes(type)) return 'chat';
    if (['incoming_call', 'missed_call'].includes(type)) return 'calls';
    if (['friend_request', 'friend_accepted'].includes(type)) return 'friends';
    return 'other';
  };

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      const category = getNotificationCategory(notif.type);
      const text = (notif.payload?.message || notif.type || '').toLowerCase();
      const sender = (notif.from?.displayName || notif.from?.email || '').toLowerCase();
      const matchesSearch = text.includes(searchQuery.toLowerCase()) || sender.includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (activeTab === 'unread') return !notif.read;
      if (activeTab === 'chat') return category === 'chat';
      if (activeTab === 'calls') return category === 'calls';
      if (activeTab === 'friends') return category === 'friends';
      return true;
    });
  }, [notifications, activeTab, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const unread = notifications.filter((n) => !n.read).length;
    const mentions = notifications.filter((n) => n.type === 'mention').length;
    const requests = notifications.filter((n) => n.type === 'friend_request').length;
    return { total: notifications.length, unread, mentions, requests };
  }, [notifications]);

  // Navigation Click Handler
  const handleItemClick = (notif) => {
    if (!notif.read) markReadMutation.mutate(notif._id);

    const refId = notif.referenceId;
    const conv = notif.conversation;

    switch (notif.type) {
      case 'friend_request':
        navigate('/friends/requests');
        break;
      case 'friend_accepted':
        navigate('/friends/list');
        break;
      case 'new_message':
      case 'mention':
        if (conv?.isGroup) {
          navigate(`/chat/group/${conv._id || conv}`);
        } else {
          navigate(`/chat/${conv?._id || conv || refId}`);
        }
        break;
      case 'incoming_call':
      case 'missed_call':
        navigate('/calls/history');
        break;
      case 'group_invite':
        navigate('/chat');
        break;
      default:
        break;
    }
  };

  // Icon Helper
  const getIcon = (type) => {
    switch (type) {
      case 'friend_request':
      case 'friend_accepted':
        return <UserPlus className="h-5 w-5 text-emerald-500" />;
      case 'new_message':
        return <MessageSquare className="h-5 w-5 text-blue-500" />;
      case 'mention':
        return <AtSign className="h-5 w-5 text-purple-500" />;
      case 'incoming_call':
      case 'missed_call':
        return <Phone className="h-5 w-5 text-amber-500" />;
      default:
        return <Bell className="h-5 w-5 text-slate-500" />;
    }
  };

  if (isLoading) return <Spinner />;

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col p-4 sm:p-6 lg:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Bell className="h-8 w-8 text-primary" />
            Notification Hub
          </h1>
          <p className="text-muted mt-1 text-sm">
            Stay updated with your latest messages, call logs, and network updates.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending || stats.unread === 0}
            className="flex-1 sm:flex-none items-center justify-center gap-2 inline-flex bg-primary/10 text-primary hover:bg-primary/20 px-4 py-2.5 rounded-xl font-medium transition-colors text-sm disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>

          <Link
            to="/settings/notifications"
            className="flex-1 sm:flex-none items-center justify-center gap-2 inline-flex bg-surface border border-border hover:bg-slate-100 dark:hover:bg-slate-800 px-4 py-2.5 rounded-xl font-medium transition-colors text-sm"
          >
            <Settings className="h-4 w-4 text-muted" />
            DND & Preferences
          </Link>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface border border-border p-4 sm:p-5 rounded-2xl hover:border-blue-500/30 transition-all shadow-xs group">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 shrink-0 group-hover:scale-105 transition-transform">
              <Inbox className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted truncate">Unread</span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.unread}</p>
          <p className="text-xs text-muted/80 mt-1 truncate">Action items waiting</p>
        </div>

        <div className="bg-surface border border-border p-4 sm:p-5 rounded-2xl hover:border-purple-500/30 transition-all shadow-xs group">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 shrink-0 group-hover:scale-105 transition-transform">
              <AtSign className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted truncate">Mentions</span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.mentions}</p>
          <p className="text-xs text-muted/80 mt-1 truncate">Direct @tag alerts</p>
        </div>

        <div className="bg-surface border border-border p-4 sm:p-5 rounded-2xl hover:border-emerald-500/30 transition-all shadow-xs group">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0 group-hover:scale-105 transition-transform">
              <UserPlus className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted truncate">Requests</span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.requests}</p>
          <p className="text-xs text-muted/80 mt-1 truncate">Friend connections</p>
        </div>

        <div className="bg-surface border border-border p-4 sm:p-5 rounded-2xl hover:border-slate-500/30 transition-all shadow-xs group">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="p-2 rounded-xl bg-slate-500/10 text-slate-500 shrink-0 group-hover:scale-105 transition-transform">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted truncate">Total History</span>
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.total}</p>
          <p className="text-xs text-muted/80 mt-1 truncate">Archived notifications</p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-surface border border-border rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
        {/* Controls / Filter Bar */}
        <div className="p-4 border-b border-border flex flex-col lg:flex-row gap-3 lg:items-center justify-between bg-surface2/40">
          
          {/* Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 scrollbar-none">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: `Unread (${stats.unread})` },
              { id: 'chat', label: 'Messages & @' },
              { id: 'calls', label: 'Calls' },
              { id: 'friends', label: 'Requests' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                    : 'text-muted hover:text-text hover:bg-surface2'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-xs sm:text-sm text-text placeholder:text-muted/70"
            />
          </div>
        </div>

        {/* Notifications List Container with padding to prevent scrollbar bleed */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-1.5 scrollbar-thin">
          {filteredNotifications.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-8 space-y-3">
              <div className="h-14 w-14 bg-surface2 rounded-full flex items-center justify-center">
                <Bell className="h-7 w-7 text-muted" />
              </div>
              <h3 className="text-lg font-semibold text-text">No notifications found</h3>
              <p className="text-muted text-sm max-w-sm">
                {searchQuery ? "No notifications match your search query." : "You're all caught up! No recent notifications."}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div
                key={notif._id}
                onClick={() => handleItemClick(notif)}
                className={`p-3.5 sm:p-4 rounded-xl flex items-start gap-3.5 cursor-pointer transition-all hover:bg-surface2/80 border border-transparent hover:border-border/60 relative group ${
                  !notif.read ? 'bg-primary/5 dark:bg-primary/10 border-primary/20' : ''
                }`}
              >
                {/* Icon Container */}
                <div className="p-2.5 bg-background border border-border rounded-xl shadow-xs shrink-0 mt-0.5">
                  {getIcon(notif.type)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <h4 className="text-sm font-semibold text-text truncate">
                        {notif.from?.displayName || notif.from?.email || 'System'}
                      </h4>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${
                        getNotificationCategory(notif.type) === 'chat'
                          ? 'bg-blue-500/10 text-blue-400'
                          : getNotificationCategory(notif.type) === 'calls'
                          ? 'bg-amber-500/10 text-amber-400'
                          : getNotificationCategory(notif.type) === 'friends'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-surface2 text-muted'
                      }`}>
                        {getNotificationCategory(notif.type) === 'chat' ? 'Message' : getNotificationCategory(notif.type).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-xs text-muted whitespace-nowrap ml-2 shrink-0">
                      {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-sm text-text/80 line-clamp-2">
                    {notif.payload?.message || getNotificationFallbackText(notif)}
                  </p>
                </div>

                {/* Unread Indicator Dot */}
                {!notif.read && (
                  <span className="h-2.5 w-2.5 bg-primary rounded-full shrink-0 mt-2 shadow-xs shadow-primary" />
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function getNotificationFallbackText(notif) {
  switch (notif.type) {
    case 'friend_request': return 'sent you a friend request';
    case 'friend_accepted': return 'accepted your friend request';
    case 'new_message': return 'sent a new message';
    case 'incoming_call': return 'started a call';
    case 'missed_call': return 'missed call from sender';
    case 'mention': return 'mentioned you in a message';
    case 'group_invite': return 'invited you to a group';
    default: return 'sent a notification';
  }
}
