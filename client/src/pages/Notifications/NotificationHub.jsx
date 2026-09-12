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
  Clock,
  Sparkles,
  Inbox,
  Plug,
  GitPullRequest,
  Mail,
  ShieldAlert,
  ExternalLink,
  Layers
} from 'lucide-react';

export default function NotificationHub() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const decrementUnread = useNotificationStore((s) => s.decrementUnread);

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unread' | 'chat' | 'plugins' | 'calls' | 'friends' | 'system'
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
  const getNotificationCategory = (type, payload) => {
    if (['new_message', 'mention', 'group_invite', 'thread_reply'].includes(type)) return 'chat';
    if (['incoming_call', 'missed_call'].includes(type)) return 'calls';
    if (['friend_request', 'friend_accepted'].includes(type)) return 'friends';
    if (
      ['integration_event', 'github_event', 'plugin_event', 'webhook_event'].includes(type) ||
      Boolean(payload?.provider || payload?.integration)
    ) {
      return 'plugins';
    }
    if (['system'].includes(type)) return 'system';
    return 'other';
  };

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      const category = getNotificationCategory(notif.type, notif.payload);
      const text = (notif.payload?.message || notif.payload?.title || notif.payload?.description || notif.type || '').toLowerCase();
      const sender = (notif.from?.displayName || notif.from?.email || notif.payload?.provider || notif.payload?.actor?.username || '').toLowerCase();
      const matchesSearch = text.includes(searchQuery.toLowerCase()) || sender.includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (activeTab === 'unread') return !notif.read;
      if (activeTab === 'chat') return category === 'chat';
      if (activeTab === 'plugins') return category === 'plugins';
      if (activeTab === 'calls') return category === 'calls';
      if (activeTab === 'friends') return category === 'friends';
      if (activeTab === 'system') return category === 'system';
      return true;
    });
  }, [notifications, activeTab, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const unread = notifications.filter((n) => !n.read).length;
    const mentions = notifications.filter((n) => n.type === 'mention').length;
    const requests = notifications.filter((n) => n.type === 'friend_request').length;
    const plugins = notifications.filter((n) => getNotificationCategory(n.type, n.payload) === 'plugins').length;
    return { total: notifications.length, unread, mentions, requests, plugins };
  }, [notifications]);

  // Navigation Click Handler
  const handleItemClick = (notif) => {
    if (!notif.read) markReadMutation.mutate(notif._id);

    const refId = notif.referenceId;
    const conv = notif.conversation;

    if (notif.payload?.url && String(notif.payload.url).startsWith('http')) {
      window.open(notif.payload.url, '_blank', 'noopener,noreferrer');
      return;
    }

    if (conv) {
      if (typeof conv === 'object' && conv.isGroup) {
        navigate(`/chat/group/${conv._id}`);
      } else {
        navigate(`/chat/${conv._id || conv}`);
      }
      return;
    }

    switch (notif.type) {
      case 'friend_request':
        navigate('/friends/requests');
        break;
      case 'friend_accepted':
        navigate('/friends/list');
        break;
      case 'new_message':
      case 'mention':
        if (refId) navigate(`/chat/${refId}`);
        else navigate('/chat');
        break;
      case 'incoming_call':
      case 'missed_call':
        navigate('/calls/history');
        break;
      case 'group_invite':
        navigate('/chat');
        break;
      case 'integration_event':
      case 'github_event':
      case 'plugin_event':
      case 'webhook_event':
        navigate('/integrations');
        break;
      default:
        break;
    }
  };

  // Icon Helper
  const getIcon = (notif) => {
    const type = notif.type;
    const provider = notif.payload?.provider || notif.payload?.integration;

    if (provider === 'github' || type === 'github_event') {
      return <GitPullRequest className="h-5 w-5 text-indigo-400" />;
    }
    if (provider === 'email_bridge' || provider === 'email') {
      return <Mail className="h-5 w-5 text-sky-400" />;
    }
    if (provider === 'sentry') {
      return <ShieldAlert className="h-5 w-5 text-rose-400" />;
    }
    if (provider === 'custom_webhook' || type === 'webhook_event' || type === 'integration_event' || type === 'plugin_event') {
      return <Plug className="h-5 w-5 text-emerald-400" />;
    }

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
      case 'system':
        return <ShieldAlert className="h-5 w-5 text-cyan-400" />;
      default:
        return <Bell className="h-5 w-5 text-slate-500" />;
    }
  };

  // Badge Helper
  const getBadge = (notif) => {
    const provider = notif.payload?.provider || notif.payload?.integration;
    if (provider === 'github' || notif.type === 'github_event') {
      return { label: 'GITHUB', style: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' };
    }
    if (provider === 'email_bridge') {
      return { label: 'EMAIL BRIDGE', style: 'bg-sky-500/10 text-sky-400 border border-sky-500/20' };
    }
    if (provider === 'sentry') {
      return { label: 'SENTRY', style: 'bg-rose-500/10 text-rose-400 border border-rose-500/20' };
    }
    if (provider || ['integration_event', 'plugin_event', 'webhook_event'].includes(notif.type)) {
      return { label: (provider || 'PLUGIN').toUpperCase(), style: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' };
    }

    const cat = getNotificationCategory(notif.type, notif.payload);
    if (cat === 'chat') return { label: 'MESSAGE', style: 'bg-blue-500/10 text-blue-400' };
    if (cat === 'calls') return { label: 'CALL', style: 'bg-amber-500/10 text-amber-400' };
    if (cat === 'friends') return { label: 'FRIEND', style: 'bg-emerald-500/10 text-emerald-400' };
    if (cat === 'system') return { label: 'SYSTEM', style: 'bg-cyan-500/10 text-cyan-400' };
    return { label: 'ALERT', style: 'bg-surface2 text-muted' };
  };

  if (isLoading) return <Spinner />;

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 min-w-0 w-full overflow-x-hidden">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5 sm:gap-3">
            <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-primary shrink-0" />
            <span>Notification Hub</span>
          </h1>
          <p className="hidden sm:block text-muted mt-1 text-sm">
            Stay updated with messages, plugin alerts, GitHub webhooks, call logs, and network updates.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending || stats.unread === 0}
            className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 sm:gap-2 inline-flex bg-primary/10 text-primary hover:bg-primary/20 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-medium transition-colors text-xs sm:text-sm disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4 shrink-0" />
            <span className="truncate">Mark All Read</span>
          </button>

          <Link
            to="/settings/notifications"
            className="flex-1 sm:flex-none min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 sm:gap-2 inline-flex bg-surface border border-border hover:bg-slate-100 dark:hover:bg-slate-800 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-medium transition-colors text-xs sm:text-sm text-text"
          >
            <Settings className="h-4 w-4 text-muted shrink-0" />
            <span className="truncate">DND & Prefs</span>
          </Link>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-surface border border-border p-3 sm:p-5 rounded-xl sm:rounded-2xl hover:border-blue-500/30 transition-all shadow-xs group min-w-0">
          <div className="flex items-center gap-2 mb-1.5 sm:mb-3 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-blue-500/10 text-blue-500 shrink-0 group-hover:scale-105 transition-transform">
              <Inbox className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Unread</span>
          </div>
          <p className="text-xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.unread}</p>
          <p className="text-[10px] sm:text-xs text-muted/80 mt-0.5 sm:mt-1 truncate">Action items waiting</p>
        </div>

        <div className="bg-surface border border-border p-3 sm:p-5 rounded-xl sm:rounded-2xl hover:border-indigo-500/30 transition-all shadow-xs group min-w-0">
          <div className="flex items-center gap-2 mb-1.5 sm:mb-3 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0 group-hover:scale-105 transition-transform">
              <Plug className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Plugins</span>
          </div>
          <p className="text-xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.plugins}</p>
          <p className="text-[10px] sm:text-xs text-muted/80 mt-0.5 sm:mt-1 truncate">Webhooks & Integrations</p>
        </div>

        <div className="bg-surface border border-border p-3 sm:p-5 rounded-xl sm:rounded-2xl hover:border-purple-500/30 transition-all shadow-xs group min-w-0">
          <div className="flex items-center gap-2 mb-1.5 sm:mb-3 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-purple-500/10 text-purple-500 shrink-0 group-hover:scale-105 transition-transform">
              <AtSign className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Mentions</span>
          </div>
          <p className="text-xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.mentions}</p>
          <p className="text-[10px] sm:text-xs text-muted/80 mt-0.5 sm:mt-1 truncate">Direct @tag alerts</p>
        </div>

        <div className="bg-surface border border-border p-3 sm:p-5 rounded-xl sm:rounded-2xl hover:border-slate-500/30 transition-all shadow-xs group min-w-0">
          <div className="flex items-center gap-2 mb-1.5 sm:mb-3 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-slate-500/10 text-slate-500 shrink-0 group-hover:scale-105 transition-transform">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Total History</span>
          </div>
          <p className="text-xl sm:text-3xl font-extrabold text-text tracking-tight">{stats.total}</p>
          <p className="text-[10px] sm:text-xs text-muted/80 mt-0.5 sm:mt-1 truncate">Archived notifications</p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-surface border border-border rounded-xl sm:rounded-2xl shadow-sm flex flex-col overflow-hidden min-w-0">
        
        {/* Controls / Filter Bar */}
        <div className="p-3 sm:p-4 border-b border-border flex flex-col lg:flex-row gap-3 lg:items-center justify-between bg-surface2/40">
          
          {/* Horizontal Scrollable Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0 scrollbar-none touch-pan-x -mx-1 px-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'unread', label: `Unread (${stats.unread})` },
              { id: 'chat', label: 'Messages & @' },
              { id: 'plugins', label: `Plugins & Webhooks (${stats.plugins})` },
              { id: 'calls', label: 'Calls' },
              { id: 'friends', label: 'Requests' },
              { id: 'system', label: 'System' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                    : 'text-muted hover:text-text hover:bg-surface2'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box - Full Width on Mobile */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 h-11 sm:h-10 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-xs sm:text-sm text-text placeholder:text-muted/70"
            />
          </div>
        </div>

        {/* Notifications List Container */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-1.5 scrollbar-thin">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center p-4 space-y-2">
              <div className="h-12 w-12 sm:h-14 sm:w-14 bg-surface2 rounded-full flex items-center justify-center">
                <Bell className="h-6 w-6 sm:h-7 sm:w-7 text-muted" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-text">No notifications found</h3>
              <p className="text-muted text-xs sm:text-sm max-w-sm">
                {searchQuery ? "No notifications match your search query." : "You're all caught up! No recent notifications."}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const badge = getBadge(notif);
              const senderTitle = notif.from?.displayName || notif.from?.email || notif.payload?.provider || notif.payload?.actor?.username || (notif.type.startsWith('github') ? 'GitHub' : 'System Event');

              return (
                <div
                  key={notif._id}
                  onClick={() => handleItemClick(notif)}
                  className={`p-3 sm:p-4 rounded-xl flex items-start gap-2.5 sm:gap-3.5 cursor-pointer transition-all hover:bg-surface2/80 border border-transparent hover:border-border/60 relative group ${
                    !notif.read ? 'bg-primary/5 dark:bg-primary/10 border-primary/20' : ''
                  }`}
                >
                  {/* Icon Container */}
                  <div className="p-2 sm:p-2.5 bg-background border border-border rounded-xl shadow-xs shrink-0 mt-0.5">
                    {getIcon(notif)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap sm:flex-nowrap items-baseline justify-between gap-x-2 gap-y-0.5 mb-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                        <h4 className="text-xs sm:text-sm font-semibold text-text truncate">
                          {senderTitle}
                        </h4>
                        <span className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full shrink-0 ${badge.style}`}>
                          {badge.label}
                        </span>
                      </div>
                      <span className="text-[10px] sm:text-xs text-muted whitespace-nowrap shrink-0 ml-auto sm:ml-0">
                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-text/80 line-clamp-2 break-words">
                      {notif.payload?.message || notif.payload?.title || getNotificationFallbackText(notif)}
                    </p>
                    {notif.payload?.url && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-primary hover:underline">
                        <span>View Details</span>
                        <ExternalLink className="w-3 h-3" />
                      </div>
                    )}
                  </div>

                  {/* Unread Indicator Dot */}
                  {!notif.read && (
                    <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 bg-primary rounded-full shrink-0 mt-2 shadow-xs shadow-primary" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function getNotificationFallbackText(notif) {
  const provider = notif.payload?.provider || notif.payload?.integration;
  if (provider === 'github' || notif.type === 'github_event') {
    return notif.payload?.title ? `GitHub: ${notif.payload.title}` : 'New GitHub activity in repository';
  }
  if (provider === 'email_bridge') {
    return notif.payload?.title ? `Email Bridge: ${notif.payload.title}` : 'New inbound email bridged to workspace';
  }
  if (provider === 'sentry') {
    return notif.payload?.title ? `Sentry Alert: ${notif.payload.title}` : 'New error alert triggered in Sentry';
  }
  if (provider || ['integration_event', 'plugin_event', 'webhook_event'].includes(notif.type)) {
    return notif.payload?.title ? `${provider || 'Plugin'}: ${notif.payload.title}` : 'New integration webhook event delivered';
  }

  switch (notif.type) {
    case 'friend_request': return 'sent you a friend request';
    case 'friend_accepted': return 'accepted your friend request';
    case 'new_message': return 'sent a new message';
    case 'incoming_call': return 'started a call';
    case 'missed_call': return 'missed call from sender';
    case 'mention': return 'mentioned you in a message';
    case 'group_invite': return 'invited you to a group';
    case 'system': return 'System update or notification';
    default: return 'sent a notification';
  }
}

