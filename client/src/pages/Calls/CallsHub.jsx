import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Phone, Video, History, Settings, Search, Clock, PhoneMissed, Loader2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getFriends } from '@/features/friends/api/friends';
import { createDirectConversation } from '@/features/chat/api/conversations';
import { getCallHistory } from '@/features/calls/api/calls';
import { useCall } from '@/features/calls/hooks/useCall';
import { useAuth } from '@/hooks/useAuth';

// ─── Avatar Helper 
function Avatar({ src, name, size = 'md' }) {
  const initials = name?.substring(0, 2).toUpperCase() || '??';
  const sizes = { sm: 'h-9 w-9 text-xs', md: 'h-12 w-12 text-sm', lg: 'h-16 w-16 text-xl' };
  if (src) return <img src={src} alt={name} className={`${sizes[size]} rounded-full object-cover ring-2 ring-border`} />;
  return (
    <div className={`${sizes[size]} flex items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover font-bold text-white ring-2 ring-border`}>
      {initials}
    </div>
  );
}

// ─── Calling Spinner Overlay 
function CallingOverlay({ friend, onCancel }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="flex flex-col items-center gap-6 rounded-3xl bg-surface/90 p-10 text-center shadow-2xl border border-border">
        <Avatar src={friend.avatar} name={friend.displayName} size="lg" />
        <div>
          <p className="text-sm text-muted mb-1">Calling…</p>
          <h2 className="text-2xl font-bold text-text">{friend.displayName}</h2>
        </div>
        <div className="flex gap-2 items-center text-primary">
          <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        <button
          onClick={onCancel}
          className="mt-2 flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white shadow-lg hover:bg-red-600 active:scale-95 transition-all"
        >
          <Phone className="h-6 w-6 rotate-[135deg]" />
        </button>
        <p className="text-xs text-muted">Tap to cancel</p>
      </div>
    </div>
  );
}

// ─── Friend Call Card 
function FriendCard({ friend, onCall, isLoading }) {
  return (
    <div className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition-all hover:border-primary/30 hover:shadow-md hover:shadow-primary/5">
      <div className="relative flex-shrink-0">
        <Avatar src={friend.avatar} name={friend.displayName} />
        {friend.isOnline && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 ring-2 ring-surface" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-text truncate">{friend.displayName || friend.username}</p>
        <p className="text-xs text-muted truncate">
          {friend.isOnline ? (
            <span className="text-green-500 font-medium">● Online</span>
          ) : (
            <span>Offline</span>
          )}
        </p>
      </div>

      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        {/* Audio Call */}
        <button
          onClick={() => onCall(friend, 'audio')}
          disabled={isLoading}
          title="Audio call"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-white active:scale-95 transition-all disabled:opacity-50"
        >
          <Phone className="h-4 w-4" />
        </button>
        {/* Video Call */}
        <button
          onClick={() => onCall(friend, 'video')}
          disabled={isLoading}
          title="Video call"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-white active:scale-95 transition-all disabled:opacity-50"
        >
          <Video className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// ─── Call History Row ─────────────────────────────────────────────────────────
function HistoryRow({ call, currentUserId }) {
  const isMissed = call.status === 'missed';
  const isCaller = call.caller?._id === currentUserId || call.caller?.id === currentUserId;
  const other = isCaller ? call.receiver : call.caller;
  const name = other?.displayName || other?.username || 'Unknown';

  const formatDuration = (seconds) => {
    if (!seconds) return '—';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    return isToday
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-surface transition-colors">
      <Avatar src={other?.avatar} name={name} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-text truncate">{name}</p>
        <p className={`text-xs flex items-center gap-1 ${isMissed ? 'text-red-500' : 'text-muted'}`}>
          {isMissed ? <PhoneMissed className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
          {isMissed ? 'Missed' : isCaller ? 'Outgoing' : 'Incoming'}
          {call.type === 'video' && ' · Video'}
        </p>
      </div>
      <div className="text-right text-xs text-muted">
        <p>{formatTime(call.startedAt || call.createdAt)}</p>
        <p>{formatDuration(call.duration)}</p>
      </div>
    </div>
  );
}

// ─── Main CallsHub Page ───────────────────────────────────────────────────────
export default function CallsHub() {
  const { user } = useAuth();
  const { startCall } = useCall();
  const [search, setSearch] = useState('');
  const [calling, setCalling] = useState(null); // { friend, type }
  const [loadingFriendId, setLoadingFriendId] = useState(null);

  const { data: friends = [], isLoading: friendsLoading } = useQuery({
    queryKey: ['friends'],
    queryFn: getFriends,
  });

  const { data: historyRaw } = useQuery({
    queryKey: ['callHistory'],
    queryFn: () => getCallHistory(1, 8),
  });
  const history = historyRaw?.calls || historyRaw || [];

  const filtered = friends.filter((f) => {
    const q = search.toLowerCase();
    return (
      f.displayName?.toLowerCase().includes(q) ||
      f.username?.toLowerCase().includes(q)
    );
  });

  const handleCall = async (friend, type) => {
    setLoadingFriendId(friend._id || friend.id);
    try {
      const friendId = friend._id || friend.id;
      // Get or create a direct conversation with this friend
      const convo = await createDirectConversation(friendId);
      const conversationId = convo._id || convo.id || convo.conversationId;

      setCalling({ friend, type });
      startCall({ conversationId, type, targetUserId: friendId });
    } catch (err) {
      console.error('Failed to start call:', err);
    } finally {
      setLoadingFriendId(null);
    }
  };

  const handleCancelCall = () => {
    setCalling(null);
    // The socket event call:rejected/call:ended from server will clean up the rest
  };

  return (
    <div className="relative flex h-full gap-6 overflow-hidden">

      {/* ── Calling overlay ── */}
      {calling && (
        <CallingOverlay friend={calling.friend} onCancel={handleCancelCall} />
      )}

      {/* ── Left: Friends dial pad ── */}
      <div className="flex w-full flex-col gap-4 lg:w-[55%]">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">Calls</h1>
            <p className="text-sm text-muted">Place a call to your friends</p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/calls/history"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-muted hover:text-text hover:border-primary/40 transition-all"
            >
              <History className="h-4 w-4" />
              History
            </Link>
            <Link
              to="/settings/calls"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-muted hover:text-text hover:border-primary/40 transition-all"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Link>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search friends…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-4 text-sm text-text placeholder:text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        {/* Friends list */}
        <div className="flex flex-col gap-2 overflow-y-auto flex-1 pr-1">
          {friendsLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
              <span className="text-sm">Loading friends…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-muted">
              <Users className="h-12 w-12 opacity-30" />
              <p className="font-medium">
                {search ? `No friends match "${search}"` : 'No friends yet'}
              </p>
              {!search && (
                <Link
                  to="/friends/search"
                  className="mt-1 rounded-xl bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/20 transition-all"
                >
                  Find people to add
                </Link>
              )}
            </div>
          ) : (
            filtered.map((friend) => (
              <FriendCard
                key={friend._id || friend.id}
                friend={friend}
                onCall={handleCall}
                isLoading={loadingFriendId === (friend._id || friend.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Right: Recent call history ── */}
      <div className="hidden lg:flex flex-col gap-4 w-[45%] rounded-2xl border border-border bg-surface/50 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-text flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted" />
            Recent
          </h2>
          <Link to="/calls/history" className="text-xs text-primary hover:underline">
            See all
          </Link>
        </div>

        <div className="flex flex-col gap-1 overflow-y-auto flex-1">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted text-center">
              <Phone className="h-10 w-10 opacity-20" />
              <p className="text-sm">No calls yet</p>
              <p className="text-xs opacity-60">Your call history will appear here</p>
            </div>
          ) : (
            history.map((call, i) => (
              <HistoryRow key={call._id || i} call={call} currentUserId={user?.id || user?._id} />
            ))
          )}
        </div>
      </div>

    </div>
  );
}