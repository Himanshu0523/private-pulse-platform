import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  toggleNotificationRead,
  deleteNotification,
  clearNotifications,
  createTestNotification
} from '@/features/notifications/api/notifications';
import { useNotificationStore } from '@/features/notifications/store/notificationStore';
import { useNotificationSocket } from '@/features/notifications/hooks/useNotificationSocket';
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
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Filter,
  Info,
  Trash2,
  PlusCircle,
  RefreshCw,
  X,
  Code2
} from 'lucide-react';

export default function NotificationHub() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const decrementUnread = useNotificationStore((s) => s.decrementUnread);

  // Hook into live Socket.IO notification stream
  useNotificationSocket();

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unread' | 'chat' | 'plugins' | 'calls' | 'friends' | 'system'
  const [providerFilter, setProviderFilter] = useState('all'); // 'all' | 'github' | 'email_bridge' | 'sentry' | 'webhook'
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlatformGuide, setShowPlatformGuide] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [selectedPayload, setSelectedPayload] = useState(null);

  // Test event form state
  const [testType, setTestType] = useState('github_event');
  const [testTitle, setTestTitle] = useState('Pull Request #42 opened: Add biometric MFA authentication');
  const [testMessage, setTestMessage] = useState('feat(auth): add passkey and biometric MFA authentication provider');
  const [testUrl, setTestUrl] = useState('https://github.com/Himanshu0523/private-pulse-platform/pull/42');

  // Fetch real notifications from database
  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['notification_hub_data'],
    queryFn: () => getNotifications({ page: 1, limit: 100 }),
    refetchInterval: 15000, // Background polling safety net in addition to WebSockets
  });

  const notifications = useMemo(() => data?.notifications || [], [data?.notifications]);

  // Sync global unread store count with real fetched notifications
  useEffect(() => {
    if (data?.notifications) {
      const count = data.notifications.filter((n) => !n.read).length;
      setUnreadCount(count);
    }
  }, [data?.notifications, setUnreadCount]);

  // Real Mutations
  const markReadMutation = useMutation({
    mutationFn: (id) => markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
      decrementUnread();
    },
  });

  const toggleReadMutation = useMutation({
    mutationFn: (id) => toggleNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
    },
  });

  const clearReadMutation = useMutation({
    mutationFn: () => clearNotifications('read'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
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

  const testNotificationMutation = useMutation({
    mutationFn: (payload) => createTestNotification(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
      setShowTestModal(false);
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

  // Filtered Real Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      const category = getNotificationCategory(notif.type, notif.payload);
      const provider = (notif.payload?.provider || notif.payload?.integration || (notif.type.startsWith('github') ? 'github' : '')).toLowerCase();
      const text = (notif.payload?.message || notif.payload?.title || notif.payload?.description || notif.type || '').toLowerCase();
      const sender = (notif.from?.displayName || notif.from?.email || notif.payload?.provider || notif.payload?.actor?.username || '').toLowerCase();
      const matchesSearch = text.includes(searchQuery.toLowerCase()) || sender.includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (activeTab === 'unread' && notif.read) return false;
      if (activeTab === 'chat' && category !== 'chat') return false;
      if (activeTab === 'plugins' && category !== 'plugins') return false;
      if (activeTab === 'calls' && category !== 'calls') return false;
      if (activeTab === 'friends' && category !== 'friends') return false;
      if (activeTab === 'system' && category !== 'system') return false;

      if (providerFilter !== 'all') {
        if (providerFilter === 'github' && !provider.includes('github') && notif.type !== 'github_event') return false;
        if (providerFilter === 'email_bridge' && !provider.includes('email')) return false;
        if (providerFilter === 'sentry' && !provider.includes('sentry')) return false;
        if (providerFilter === 'webhook' && !['custom_webhook', 'webhook_event'].includes(provider) && notif.type !== 'webhook_event') return false;
      }

      return true;
    });
  }, [notifications, activeTab, providerFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const unread = notifications.filter((n) => !n.read).length;
    const mentions = notifications.filter((n) => n.type === 'mention' || n.type === 'new_message').length;
    const requests = notifications.filter((n) => n.type === 'friend_request').length;
    const plugins = notifications.filter((n) => getNotificationCategory(n.type, n.payload) === 'plugins').length;
    const calls = notifications.filter((n) => getNotificationCategory(n.type, n.payload) === 'calls').length;
    return { total: notifications.length, unread, mentions, requests, plugins, calls };
  }, [notifications]);

  // Group notifications into Timeline sections (Today, Yesterday, Earlier)
  const timelineGroups = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterday = today - 86400000;
    const thisWeek = today - 6 * 86400000;

    const groups = {
      today: [],
      yesterday: [],
      thisWeek: [],
      earlier: []
    };

    filteredNotifications.forEach(item => {
      const time = new Date(item.createdAt).getTime();
      if (time >= today) {
        groups.today.push(item);
      } else if (time >= yesterday) {
        groups.yesterday.push(item);
      } else if (time >= thisWeek) {
        groups.thisWeek.push(item);
      } else {
        groups.earlier.push(item);
      }
    });

    return groups;
  }, [filteredNotifications]);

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
    const provider = (notif.payload?.provider || notif.payload?.integration || '').toLowerCase();

    if (provider.includes('github') || type === 'github_event') {
      return <GitPullRequest className="h-5 w-5 text-indigo-400" />;
    }
    if (provider.includes('email')) {
      return <Mail className="h-5 w-5 text-sky-400" />;
    }
    if (provider.includes('sentry')) {
      return <ShieldAlert className="h-5 w-5 text-rose-400" />;
    }
    if (provider.includes('webhook') || ['webhook_event', 'integration_event', 'plugin_event'].includes(type)) {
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
    const provider = (notif.payload?.provider || notif.payload?.integration || '').toLowerCase();
    if (provider.includes('github') || notif.type === 'github_event') {
      return { label: 'GITHUB', style: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' };
    }
    if (provider.includes('email')) {
      return { label: 'EMAIL BRIDGE', style: 'bg-sky-500/10 text-sky-400 border border-sky-500/20' };
    }
    if (provider.includes('sentry')) {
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

  const handleCreateTestEvent = (e) => {
    e.preventDefault();
    testNotificationMutation.mutate({
      type: testType,
      title: testTitle,
      message: testMessage,
      url: testUrl,
      provider: testType === 'github_event' ? 'github' : testType === 'integration_event' ? 'custom_webhook' : undefined
    });
  };

  if (isLoading) return <Spinner />;

  return (
    <div className="w-full max-w-7xl mx-auto min-h-full flex flex-col p-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 min-w-0 overflow-x-hidden">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5 sm:gap-3">
            <Bell className="h-6 w-6 sm:h-8 sm:w-8 text-primary shrink-0" />
            <span>Notification & Activity Hub</span>
          </h1>
          <p className="text-muted mt-1 text-xs sm:text-sm">
            Live real-time notification stream connecting encrypted messaging, developer plugins, GitHub events, and audio/video calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Refresh Button */}
          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="p-2 sm:px-3 sm:py-2 bg-surface border border-border hover:bg-surface2 rounded-xl text-xs sm:text-sm font-medium text-text transition-colors flex items-center gap-1.5"
            title="Refresh Notification Feed"
          >
            <RefreshCw className={`h-4 w-4 text-muted ${isRefetching ? 'animate-spin text-primary' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Test Event Simulator */}
          <button
            onClick={() => setShowTestModal(true)}
            className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0 items-center justify-center gap-1.5 inline-flex bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors"
            title="Simulate / Trigger Live Activity Event"
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span>Simulate Event</span>
          </button>

          {/* Platform Guide Toggle */}
          <button
            onClick={() => setShowPlatformGuide(!showPlatformGuide)}
            className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0 items-center justify-center gap-1.5 inline-flex bg-surface border border-border hover:bg-surface2 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-text transition-colors"
          >
            <Info className="h-4 w-4 text-primary shrink-0" />
            <span>{showPlatformGuide ? 'Hide Guide' : 'Guide'}</span>
            {showPlatformGuide ? <ChevronUp className="h-3.5 w-3.5 text-muted" /> : <ChevronDown className="h-3.5 w-3.5 text-muted" />}
          </button>

          {/* Mark All Read */}
          <button
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending || stats.unread === 0}
            className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0 items-center justify-center gap-1.5 inline-flex bg-primary/10 text-primary hover:bg-primary/20 px-3.5 py-2 rounded-xl font-medium transition-colors text-xs sm:text-sm disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4 shrink-0" />
            <span className="truncate">Mark All Read</span>
          </button>

          {/* Clear Read Notifications */}
          <button
            onClick={() => clearReadMutation.mutate()}
            disabled={clearReadMutation.isPending || (stats.total - stats.unread === 0)}
            className="p-2 sm:px-3 sm:py-2 bg-surface border border-border hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-400 rounded-xl text-xs sm:text-sm font-medium text-muted transition-colors flex items-center gap-1.5 disabled:opacity-40"
            title="Clear already read notifications"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Clear Read</span>
          </button>

          <Link
            to="/settings/notifications"
            className="min-h-[40px] sm:min-h-0 items-center justify-center gap-1.5 inline-flex bg-surface border border-border hover:bg-surface2 px-3 py-2 rounded-xl font-medium transition-colors text-xs sm:text-sm text-text"
            title="Notification Preferences & DND"
          >
            <Settings className="h-4 w-4 text-muted shrink-0" />
          </Link>
        </div>
      </div>

      {/* Expandable Pulse Platform Stream Guide */}
      {showPlatformGuide && (
        <div className="bg-gradient-to-r from-primary/10 via-indigo-500/5 to-purple-500/10 border border-primary/20 rounded-2xl p-4 sm:p-5 animate-in fade-in duration-300 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-primary shrink-0" />
            <h3 className="text-sm font-bold text-text uppercase tracking-wider">
              Pulse Notification Classification & Activity Streams
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-surface/80 rounded-xl border border-border/80">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-400 mb-1">
                <GitPullRequest className="w-4 h-4 shrink-0" />
                <span>Plugins & Webhooks</span>
              </div>
              <p className="text-muted leading-relaxed">
                Automated events from connected GitHub repos (PRs, issues, commits), Sentry errors, and custom webhooks.
              </p>
            </div>
            <div className="p-3 bg-surface/80 rounded-xl border border-border/80">
              <div className="flex items-center gap-1.5 font-semibold text-blue-400 mb-1">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Chat & E2EE Messages</span>
              </div>
              <p className="text-muted leading-relaxed">
                Direct 1:1 encrypted messages, group discussions, thread replies, and direct @mentions.
              </p>
            </div>
            <div className="p-3 bg-surface/80 rounded-xl border border-border/80">
              <div className="flex items-center gap-1.5 font-semibold text-amber-400 mb-1">
                <Phone className="w-4 h-4 shrink-0" />
                <span>Voice & SFU Video Calls</span>
              </div>
              <p className="text-muted leading-relaxed">
                Instant meeting room links, incoming video/audio calls, missed rings, and scheduled syncs.
              </p>
            </div>
            <div className="p-3 bg-surface/80 rounded-xl border border-border/80">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-400 mb-1">
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Collaborator Presence</span>
              </div>
              <p className="text-muted leading-relaxed">
                Friend requests, network connection updates, and workspace member join invites.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Section */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3.5">
        <div 
          onClick={() => { setActiveTab('unread'); setProviderFilter('all'); }}
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer shadow-xs min-w-0 ${
            activeTab === 'unread' ? 'bg-primary/10 border-primary shadow-sm' : 'bg-surface border-border hover:border-blue-500/30'
          }`}
        >
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <Inbox className="h-4 w-4 text-blue-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Unread</span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-text tracking-tight">{stats.unread}</p>
          <p className="text-[10px] text-muted truncate">Pending action</p>
        </div>

        <div 
          onClick={() => { setActiveTab('plugins'); setProviderFilter('all'); }}
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer shadow-xs min-w-0 ${
            activeTab === 'plugins' ? 'bg-indigo-500/10 border-indigo-500 shadow-sm' : 'bg-surface border-border hover:border-indigo-500/30'
          }`}
        >
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <Plug className="h-4 w-4 text-indigo-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Plugins</span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-text tracking-tight">{stats.plugins}</p>
          <p className="text-[10px] text-muted truncate">GitHub & Webhooks</p>
        </div>

        <div 
          onClick={() => { setActiveTab('chat'); setProviderFilter('all'); }}
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer shadow-xs min-w-0 ${
            activeTab === 'chat' ? 'bg-purple-500/10 border-purple-500 shadow-sm' : 'bg-surface border-border hover:border-purple-500/30'
          }`}
        >
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <AtSign className="h-4 w-4 text-purple-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Messages & @</span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-text tracking-tight">{stats.mentions}</p>
          <p className="text-[10px] text-muted truncate">Direct & tags</p>
        </div>

        <div 
          onClick={() => { setActiveTab('calls'); setProviderFilter('all'); }}
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer shadow-xs min-w-0 ${
            activeTab === 'calls' ? 'bg-amber-500/10 border-amber-500 shadow-sm' : 'bg-surface border-border hover:border-amber-500/30'
          }`}
        >
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <Phone className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">Meetings</span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-text tracking-tight">{stats.calls}</p>
          <p className="text-[10px] text-muted truncate">Audio/Video</p>
        </div>

        <div 
          onClick={() => { setActiveTab('all'); setProviderFilter('all'); }}
          className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all cursor-pointer shadow-xs min-w-0 ${
            activeTab === 'all' && providerFilter === 'all' ? 'bg-slate-500/10 border-slate-400 shadow-sm' : 'bg-surface border-border hover:border-slate-500/30'
          }`}
        >
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <Clock className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted truncate">All History</span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-text tracking-tight">{stats.total}</p>
          <p className="text-[10px] text-muted truncate">Full timeline</p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-surface border border-border rounded-xl sm:rounded-2xl shadow-sm flex flex-col overflow-hidden min-w-0">
        
        {/* Controls / Filter Bar */}
        <div className="p-3 sm:p-4 border-b border-border flex flex-col gap-3 bg-surface2/40">
          
          {/* Main Category Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full pb-1 lg:pb-0 scrollbar-none touch-pan-x -mx-1 px-1">
              {[
                { id: 'all', label: 'All History' },
                { id: 'unread', label: `Unread (${stats.unread})` },
                { id: 'plugins', label: `Plugins & Webhooks (${stats.plugins})` },
                { id: 'chat', label: 'Messages & @' },
                { id: 'calls', label: 'Meetings & Calls' },
                { id: 'friends', label: 'Requests' },
                { id: 'system', label: 'System' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted hover:text-text hover:bg-surface2'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Plugin Sub-filters & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1 border-t border-border/50">
            {activeTab === 'plugins' ? (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                <span className="text-[11px] font-semibold text-muted uppercase tracking-wider shrink-0 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Provider:
                </span>
                {[
                  { id: 'all', label: 'All Plugins' },
                  { id: 'github', label: 'GitHub' },
                  { id: 'email_bridge', label: 'Email Bridge' },
                  { id: 'sentry', label: 'Sentry' },
                  { id: 'webhook', label: 'Custom Webhooks' }
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => setProviderFilter(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs transition-all shrink-0 ${
                      providerFilter === p.id
                        ? 'bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/40'
                        : 'bg-surface text-muted hover:text-text border border-border'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span>Timeline view sorted by live database timestamp</span>
              </div>
            )}

            {/* Search Input */}
            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted pointer-events-none" />
              <input
                type="text"
                placeholder="Search events, authors, plugins..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 h-9 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all text-xs text-text placeholder:text-muted/70"
              />
            </div>
          </div>
        </div>

        {/* Real Notifications Timeline List */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-4 scrollbar-thin">
          {filteredNotifications.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center p-4 space-y-3">
              <div className="h-14 w-14 bg-surface2 rounded-full flex items-center justify-center">
                <Bell className="h-7 w-7 text-muted" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-text">No real activity found</h3>
              <p className="text-muted text-xs sm:text-sm max-w-sm">
                {searchQuery
                  ? "No notifications match your search query."
                  : "You're all caught up! No recent notifications in this category. You can trigger a live simulation event below."}
              </p>
              <button
                onClick={() => setShowTestModal(true)}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-xs font-semibold transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Simulate Real Notification</span>
              </button>
            </div>
          ) : (
            <>
              {renderTimelineSection('Today', timelineGroups.today, handleItemClick, toggleReadMutation, deleteMutation, setSelectedPayload, getIcon, getBadge)}
              {renderTimelineSection('Yesterday', timelineGroups.yesterday, handleItemClick, toggleReadMutation, deleteMutation, setSelectedPayload, getIcon, getBadge)}
              {renderTimelineSection('This Week', timelineGroups.thisWeek, handleItemClick, toggleReadMutation, deleteMutation, setSelectedPayload, getIcon, getBadge)}
              {renderTimelineSection('Earlier History', timelineGroups.earlier, handleItemClick, toggleReadMutation, deleteMutation, setSelectedPayload, getIcon, getBadge)}
            </>
          )}
        </div>
      </div>

      {/* Test / Simulation Modal */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-text">Simulate Live Real Notification</h3>
              </div>
              <button
                onClick={() => setShowTestModal(false)}
                className="p-1 text-muted hover:text-text rounded-lg hover:bg-surface2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-muted">
              Creates a live notification document in MongoDB and immediately emits it over Socket.IO to test the real-time event pipeline.
            </p>

            <form onSubmit={handleCreateTestEvent} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-text mb-1">Notification Event Type</label>
                <select
                  value={testType}
                  onChange={(e) => {
                    setTestType(e.target.value);
                    if (e.target.value === 'github_event') {
                      setTestTitle('Pull Request #42 opened: Add biometric MFA');
                      setTestMessage('feat(auth): add passkey and biometric MFA authentication provider');
                      setTestUrl('https://github.com/Himanshu0523/private-pulse-platform/pull/42');
                    } else if (e.target.value === 'new_message') {
                      setTestTitle('Alex Turner');
                      setTestMessage('Hey, have you reviewed the new security audit report?');
                      setTestUrl('/chat');
                    } else if (e.target.value === 'incoming_call') {
                      setTestTitle('Team Sync Room');
                      setTestMessage('Sarah started a video meeting in Frontend Engineering');
                      setTestUrl('/calls/history');
                    } else if (e.target.value === 'friend_request') {
                      setTestTitle('Connection Request');
                      setTestMessage('David sent you a connection request.');
                      setTestUrl('/friends/requests');
                    } else {
                      setTestTitle('Security Alert');
                      setTestMessage('New API token generated for workspace deployment.');
                      setTestUrl('/notifications');
                    }
                  }}
                  className="w-full h-9 px-3 rounded-xl border border-border bg-background text-text focus:ring-2 focus:ring-primary/20 outline-none"
                >
                  <option value="github_event">GitHub Event (PR / Issue)</option>
                  <option value="integration_event">Developer Webhook Event</option>
                  <option value="new_message">Direct Message / Mention</option>
                  <option value="incoming_call">Voice / Video Meeting Call</option>
                  <option value="friend_request">Friend / Collaborator Request</option>
                  <option value="system">System & Security Alert</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-text mb-1">Title / Sender</label>
                <input
                  type="text"
                  required
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border bg-background text-text focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-text mb-1">Message Content</label>
                <textarea
                  rows={2}
                  required
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-border bg-background text-text focus:ring-2 focus:ring-primary/20 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block font-medium text-text mb-1">Target Deep Link / URL</label>
                <input
                  type="text"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-border bg-background text-text focus:ring-2 focus:ring-primary/20 outline-none font-mono text-[11px]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowTestModal(false)}
                  className="px-3.5 py-2 rounded-xl bg-surface2 hover:bg-surface2/80 text-text font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={testNotificationMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-white hover:bg-primary/90 font-medium inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{testNotificationMutation.isPending ? 'Emitting...' : 'Emit Notification'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JSON Payload Inspection Modal */}
      {selectedPayload && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-text">Notification Event Payload</h3>
              </div>
              <button
                onClick={() => setSelectedPayload(null)}
                className="p-1 text-muted hover:text-text rounded-lg hover:bg-surface2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <pre className="p-3 bg-background border border-border rounded-xl text-[11px] font-mono text-text overflow-x-auto max-h-72 scrollbar-thin">
              {JSON.stringify(selectedPayload, null, 2)}
            </pre>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedPayload(null)}
                className="px-4 py-1.5 rounded-xl bg-surface2 hover:bg-surface2/80 text-text font-medium text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function renderTimelineSection(title, items, handleItemClick, toggleReadMutation, deleteMutation, setSelectedPayload, getIcon, getBadge) {
  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted/80">{title}</h3>
        <div className="flex-1 h-px bg-border/60"></div>
        <span className="text-[10px] text-muted font-mono">{items.length} {items.length === 1 ? 'event' : 'events'}</span>
      </div>

      <div className="space-y-1.5">
        {items.map((notif) => {
          const badge = getBadge(notif);
          const senderTitle = notif.from?.displayName || notif.from?.email || notif.payload?.provider || notif.payload?.actor?.username || (notif.type.startsWith('github') ? 'GitHub' : 'System Event');

          return (
            <div
              key={notif._id}
              onClick={() => handleItemClick(notif)}
              className={`p-3 sm:p-3.5 rounded-xl flex items-start gap-2.5 sm:gap-3.5 cursor-pointer transition-all hover:bg-surface2/80 border border-transparent hover:border-border/60 relative group ${
                !notif.read ? 'bg-primary/5 dark:bg-primary/10 border-primary/20 shadow-xs' : 'bg-surface'
              }`}
            >
              {/* Icon Container */}
              <div className="p-2 sm:p-2.5 bg-background border border-border rounded-xl shadow-xs shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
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
                  <span className="text-[10px] sm:text-xs text-muted whitespace-nowrap shrink-0 ml-auto sm:ml-0 font-mono">
                    {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-text/80 line-clamp-2 break-words">
                  {notif.payload?.message || notif.payload?.title || getNotificationFallbackText(notif)}
                </p>
                <div className="mt-1 flex items-center gap-3">
                  {notif.payload?.url && (
                    <div className="flex items-center gap-1 text-[11px] text-primary hover:underline">
                      <span>{String(notif.payload.url).startsWith('http') ? 'View in External Tool' : 'Go to Target'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </div>
                  )}
                  {notif.payload && Object.keys(notif.payload).length > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPayload(notif.payload);
                      }}
                      className="text-[10px] text-muted hover:text-text font-mono inline-flex items-center gap-0.5"
                    >
                      <Code2 className="w-3 h-3" />
                      <span>Data</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Actions on Item: Toggle Read, Delete, Indicator */}
              <div className="flex items-center gap-1.5 shrink-0 mt-1">
                {/* Toggle Read */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleReadMutation.mutate(notif._id);
                  }}
                  title={notif.read ? "Mark as unread" : "Mark as read"}
                  className="p-1 hover:bg-surface2 rounded text-muted hover:text-text transition-all text-xs opacity-80 sm:opacity-0 group-hover:opacity-100"
                >
                  <CheckCircle2 className={`w-4 h-4 ${notif.read ? 'text-muted' : 'text-primary'}`} />
                </button>

                {/* Delete */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(notif._id);
                  }}
                  title="Delete notification"
                  className="p-1 hover:bg-rose-500/10 rounded text-muted hover:text-rose-400 transition-all text-xs opacity-80 sm:opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                {/* Unread indicator */}
                {!notif.read && (
                  <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 bg-primary rounded-full shadow-xs shadow-primary shrink-0" />
                )}
              </div>
            </div>
          );
        })}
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
