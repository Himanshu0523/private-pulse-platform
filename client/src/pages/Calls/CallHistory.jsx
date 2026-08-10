import { useState } from 'react';
import { useCallHistory } from '@/features/calls/hooks/useCallHistory';
import { useCall } from '@/features/calls/hooks/useCall';
import { createDirectConversation } from '@/features/chat/api/conversations';
import { useAuth } from '@/hooks/useAuth';
import { Link, useNavigate } from 'react-router-dom';
import {
  Phone,
  Video,
  PhoneMissed,
  PhoneIncoming,
  PhoneOutgoing,
  Search,
  ArrowLeft,
  Settings,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Calendar
} from 'lucide-react';

// ─── Avatar Component ───────────────────────────────────────────────────────
function Avatar({ src, name, size = 'md' }) {
  const initials = name?.substring(0, 2).toUpperCase() || '??';
  const sizes = { sm: 'h-10 w-10 text-xs', md: 'h-12 w-12 text-sm', lg: 'h-14 w-14 text-base' };
  if (src) {
    return <img src={src} alt={name} className={`${sizes[size]} rounded-full object-cover ring-2 ring-border/50`} />;
  }
  return (
    <div
      className={`${sizes[size]} flex items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover font-bold text-white ring-2 ring-border/50 shadow-sm`}
    >
      {initials}
    </div>
  );
}

// ─── Main Call History Page ────────────────────────────────────────────────
export default function CallHistoryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { startCall } = useCall();
  const { calls, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useCallHistory();

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'missed' | 'video' | 'audio'
  const [callingId, setCallingId] = useState(null);

  const currentUserId = user?.id || user?._id;

  // ─── Filtering Logic ──────────────────────────────────────────────────────
  const filteredCalls = calls.filter((call) => {
    // 1. Participant name match
    const isCaller = call.initiator?._id === currentUserId || call.initiator?.id === currentUserId;
    const otherUser = isCaller
      ? call.participants?.find((p) => (p.user?._id || p.user) !== currentUserId)?.user
      : call.initiator;

    const otherName = otherUser?.displayName || otherUser?.username || 'Unknown User';
    const matchesSearch = otherName.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    // 2. Tab filter
    if (activeTab === 'missed') return call.status === 'missed';
    if (activeTab === 'video') return call.type === 'video';
    if (activeTab === 'audio') return call.type === 'audio';

    return true;
  });

  // ─── Redial Callback ──────────────────────────────────────────────────────
  const handleRedial = async (targetUser, type) => {
    const friendId = targetUser?._id || targetUser?.id;
    if (!friendId) return;

    setCallingId(friendId);
    try {
      const convo = await createDirectConversation(friendId);
      const conversationId = convo._id || convo.id || convo.conversationId;
      startCall({ conversationId, type, targetUserId: friendId, targetUser });
    } catch (err) {
      console.error('Failed to redial call:', err);
    } finally {
      setCallingId(null);
    }
  };

  // ─── Formatting Helpers ──────────────────────────────────────────────────
  const formatDuration = (seconds) => {
    if (!seconds) return '0s';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();

    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `Today at ${timeStr}`;

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return `Yesterday at ${timeStr}`;

    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
  };

  // ─── Stats ────────────────────────────────────────────────────────────────
  const totalCount = calls.length;
  const missedCount = calls.filter((c) => c.status === 'missed').length;
  const completedCount = calls.filter((c) => c.status === 'ended' || c.status === 'accepted').length;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full animate-fadeIn">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/calls')}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-surface text-muted hover:text-text hover:border-primary/40 transition-all active:scale-95"
            title="Back to Calls Hub"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-text flex items-center gap-2">
              <Clock className="h-6 w-6 text-primary" />
              Call History
            </h1>
            <p className="text-sm text-muted">View logs and redial past audio and video calls</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/settings/calls"
            className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-muted hover:text-text hover:border-primary/40 transition-all"
          >
            <Settings className="h-4 w-4" />
            Call Settings
          </Link>
        </div>
      </div>

      {/* ── Overview Metrics Cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Phone className="h-6 w-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-text">{totalCount}</p>
            <p className="text-xs text-muted">Total Calls Logged</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-text">{completedCount}</p>
            <p className="text-xs text-muted">Completed Calls</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
            <PhoneMissed className="h-6 w-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-text">{missedCount}</p>
            <p className="text-xs text-muted">Missed Calls</p>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Controls ── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search by participant name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-text placeholder:text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 rounded-2xl border border-border bg-surface p-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'missed', label: 'Missed' },
            { id: 'video', label: 'Video' },
            { id: 'audio', label: 'Audio' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-4 py-1.5 text-xs font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-md shadow-primary/20'
                  : 'text-muted hover:text-text hover:bg-surface/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Call History List ── */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm">Fetching call records…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-red-500/20 bg-red-500/5 py-16 text-center text-red-500">
          <XCircle className="h-10 w-10 opacity-70" />
          <p className="font-semibold">Failed to load call history</p>
          <p className="text-xs text-muted">{error?.message || 'Please check your connection and try again.'}</p>
        </div>
      ) : filteredCalls.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-border bg-surface/50 py-20 text-center text-muted">
          <Clock className="h-12 w-12 opacity-30" />
          <div>
            <p className="text-base font-semibold text-text">No calls found</p>
            <p className="text-xs text-muted mt-1">
              {search ? `No call entries matching "${search}"` : 'Your call history is currently empty.'}
            </p>
          </div>
          {search && (
            <button
              onClick={() => setSearch('')}
              className="rounded-xl bg-primary/10 px-4 py-2 text-xs font-semibold text-primary hover:bg-primary/20 transition-all"
            >
              Clear search filter
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredCalls.map((call) => {
            const isCaller = call.initiator?._id === currentUserId || call.initiator?.id === currentUserId;
            // Find target friend / recipient
            const otherUser = isCaller
              ? call.participants?.find((p) => (p.user?._id || p.user) !== currentUserId)?.user
              : call.initiator;

            const name = otherUser?.displayName || otherUser?.username || 'Unknown Participant';
            const avatar = otherUser?.avatar;
            const isMissed = call.status === 'missed';
            const isRejected = call.status === 'rejected';
            const isVideo = call.type === 'video';
            const isBusy = callingId === (otherUser?._id || otherUser?.id);

            return (
              <div
                key={call._id}
                className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 transition-all hover:border-primary/30 hover:shadow-md hover:shadow-primary/5"
              >
                {/* Left: User & Call Details */}
                <div className="flex items-center gap-4 min-w-0">
                  <Avatar src={avatar} name={name} size="md" />

                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-text truncate">{name}</h3>
                      {/* Call Direction Indicator */}
                      <span
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          isMissed
                            ? 'bg-red-500/10 text-red-500 border border-red-500/20'
                            : isRejected
                            ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                        }`}
                      >
                        {isMissed ? (
                          <>
                            <PhoneMissed className="h-3 w-3" /> Missed
                          </>
                        ) : isCaller ? (
                          <>
                            <PhoneOutgoing className="h-3 w-3" /> Outgoing
                          </>
                        ) : (
                          <>
                            <PhoneIncoming className="h-3 w-3" /> Incoming
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted mt-1">
                      {/* Type */}
                      <span className="flex items-center gap-1">
                        {isVideo ? <Video className="h-3.5 w-3.5 text-primary" /> : <Phone className="h-3.5 w-3.5 text-primary" />}
                        {isVideo ? 'Video Call' : 'Audio Call'}
                      </span>
                      <span>•</span>
                      {/* Timestamp */}
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDateTime(call.startedAt || call.createdAt)}
                      </span>
                      <span>•</span>
                      {/* Duration */}
                      <span>Duration: {formatDuration(call.duration)}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Quick Action Buttons (Redial) */}
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => handleRedial(otherUser, 'audio')}
                    disabled={isBusy || !otherUser}
                    title="Redial Audio Call"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white active:scale-95 transition-all disabled:opacity-50"
                  >
                    {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
                  </button>

                  <button
                    onClick={() => handleRedial(otherUser, 'video')}
                    disabled={isBusy || !otherUser}
                    title="Redial Video Call"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white active:scale-95 transition-all disabled:opacity-50"
                  >
                    {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            );
          })}

          {/* Load More Button */}
          {hasNextPage && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="flex items-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-6 py-3 text-sm font-semibold text-primary hover:bg-primary hover:text-white transition-all disabled:opacity-50"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading more history…
                  </>
                ) : (
                  'Load More Call Records'
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}