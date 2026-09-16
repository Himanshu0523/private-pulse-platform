import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useFriends } from '@/features/friends/hooks/useFriends'
import { useFriendRequestsQuery } from '@/features/friends/hooks/useFriendRequestsQuery'
import { useFriendRequestsMutations } from '@/features/friends/hooks/useFriendRequests'
import { useRecommendations } from '@/features/friends/hooks/useRecommendations'
import { useSearchUsers } from '@/features/friends/hooks/useSearchUsers'
import {
  sendFriendRequest,
  removeFriend,
  blockUser,
  getBlockedUsers,
  unblockUser,
} from '@/features/friends/api/friends'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/context/ToastContext'


function getInitials(name = '') {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

const STATUS_COLORS = {
  online: '#22c55e',
  away: '#f59e0b',
  busy: '#ef4444',
  offline: '#6b7280',
}

function Avatar({ src, name, size = 48, status }) {
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {src ? (
        <img
          src={src}
          alt={name}
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            objectFit: 'cover',
            border: '2px solid rgba(139,92,246,0.3)',
          }}
        />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: size * 0.35,
            border: '2px solid rgba(139,92,246,0.3)',
          }}
        >
          {getInitials(name)}
        </div>
      )}
      {status && (
        <span
          style={{
            position: 'absolute',
            bottom: 2,
            right: 2,
            width: size * 0.25,
            height: size * 0.25,
            borderRadius: '50%',
            background: STATUS_COLORS[status] || STATUS_COLORS.offline,
            border: '2px solid #0f0f1a',
          }}
        />
      )}
    </div>
  )
}

function ActionBtn({ children, onClick, disabled, variant = 'primary', style = {} }) {
  const base = {
    border: 'none',
    borderRadius: 8,
    padding: '7px 16px',
    fontSize: 13,
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    transition: 'all 0.2s',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    whiteSpace: 'nowrap',
    ...style,
  }
  const variants = {
    primary: { background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff' },
    danger: { background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' },
    ghost: { background: 'var(--surface2)', color: 'var(--text-muted)', border: '1px solid var(--border)' },
    success: { background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)' },
  }
  return (
    <button onClick={onClick} disabled={disabled} style={{ ...base, ...variants[variant] }}>
      {children}
    </button>
  )
}

function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="text-center py-14 px-5">
      <div className="text-5xl mb-4">{icon}</div>
      <h3 className="text-text text-xl font-semibold mb-2">{title}</h3>
      <p className="text-muted text-sm mb-6">{subtitle}</p>
      {action}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-surface2 rounded-2xl h-20 animate-pulse border border-border"
        />
      ))}
    </div>
  )
}

// ─── Sub-sections ────────────────────────────────────────────────────────────

function MyFriendsSection() {
  const { data: friends = [], isLoading } = useFriends()
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  const removeMut = useMutation({
    mutationFn: removeFriend,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      showToast('Friend removed')
    },
    onError: () => showToast('Failed to remove friend', 'error'),
  })

  const blockMut = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] })
      showToast('User blocked')
    },
    onError: () => showToast('Failed to block user', 'error'),
  })

  if (isLoading) return <Skeleton />
  if (!friends.length)
    return (
      <EmptyState
        icon="👥"
        title="No friends yet"
        subtitle="Search for people to add or check your recommendations below"
      />
    )

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
      {friends.map((friend) => (
        <div key={friend._id} className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 transition-all hover:border-primary/40 hover:shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Avatar src={friend.avatar} name={friend.displayName} status={friend.status} size={46} />
            <div className="min-w-0 flex-1">
              <Link
                to={`/users/${friend._id}`}
                className="text-text font-semibold text-sm sm:text-base hover:underline block truncate"
              >
                {friend.displayName}
              </Link>
              <p className="text-muted text-xs capitalize">
                {friend.status || 'offline'}
              </p>
              {friend.bio && (
                <p className="text-muted text-xs mt-0.5 truncate">
                  {friend.bio}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <ActionBtn
              variant="ghost"
              onClick={() => removeMut.mutate(friend._id)}
              disabled={removeMut.isPending}
            >
              Remove
            </ActionBtn>
            <ActionBtn
              variant="danger"
              onClick={() => blockMut.mutate(friend._id)}
              disabled={blockMut.isPending}
            >
              Block
            </ActionBtn>
          </div>
        </div>
      ))}
    </div>
  )
}

function RequestsSection() {
  // ✅ Use the QUERY hook (not mutation) to fetch the list
  const { data: requests = [], isLoading } = useFriendRequestsQuery()
  // ✅ Use the MUTATIONS hook for accept / reject actions
  const { acceptMutation, rejectMutation } = useFriendRequestsMutations()

  if (isLoading) return <Skeleton />
  if (!requests.length)
    return <EmptyState icon="📬" title="No pending requests" subtitle="You're all caught up!" />

  return (
    <div className="flex flex-col gap-3">
      {requests.map((req) => (
        <div key={req._id} className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 transition-all hover:border-primary/40 hover:shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar src={req.requester?.avatar} name={req.requester?.displayName} size={46} />
            <div className="min-w-0 flex-1">
              <p className="text-text font-semibold text-sm sm:text-base truncate">{req.requester?.displayName}</p>
              <p className="text-muted text-xs mt-0.5 truncate">{req.requester?.email}</p>
              <p className="text-primary text-xs mt-0.5 font-medium">Wants to connect with you</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <ActionBtn
              variant="success"
              onClick={() => acceptMutation.mutate(req._id)}
              disabled={acceptMutation.isPending}
            >
              ✓ Accept
            </ActionBtn>
            <ActionBtn
              variant="danger"
              onClick={() => rejectMutation.mutate(req._id)}
              disabled={rejectMutation.isPending}
            >
              Decline
            </ActionBtn>
          </div>
        </div>
      ))}
    </div>
  )
}

function DiscoverSection() {
  const [searchQuery, setSearchQuery] = useState('')
  const { data: searchResults, isLoading: isSearching } = useSearchUsers(searchQuery)
  const { data: recommendations = [], isLoading: isLoadingRecs } = useRecommendations()
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  const sendMut = useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-recommendations'] })
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      showToast('Friend request sent! 🚀')
    },
    onError: (err) => showToast(err.response?.data?.message || 'Failed to send request', 'error'),
  })

  const blockMut = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-recommendations'] })
      queryClient.invalidateQueries({ queryKey: ['search-users'] })
      showToast('User blocked')
    },
    onError: () => showToast('Failed to block user', 'error'),
  })

  const isSearchMode = searchQuery.length > 1
  const displayUsers = isSearchMode ? (searchResults?.results || []) : recommendations
  const loading = isSearchMode ? isSearching : isLoadingRecs

  return (
    <div>
      {/* Search bar */}
      <div style={{ position: 'relative', marginBottom: 28 }}>
        <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 18 }} className="text-muted">🔍</span>
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or email…"
          className="w-full py-3.5 pr-4 pl-12 bg-surface2 border border-border rounded-xl text-text text-sm outline-none transition-colors focus:border-primary placeholder:text-muted"
        />
      </div>

      <h3 className="text-muted text-xs font-semibold tracking-wider uppercase mb-4">
        {isSearchMode ? `Search Results` : '✨ People You May Know'}
      </h3>

      {loading && <Skeleton />}

      {!loading && displayUsers.length === 0 && (
        <EmptyState
          icon={isSearchMode ? '🔍' : '🌐'}
          title={isSearchMode ? 'No users found' : 'No suggestions right now'}
          subtitle={isSearchMode ? 'Try a different name or email' : "Add some friends first and we'll suggest people you might know"}
        />
      )}

      {!loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {displayUsers.map((user) => (
            <div key={user._id} style={{ ...cardStyle, flexDirection: 'column', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%' }}>
                <Avatar src={user.avatar} name={user.displayName} status={user.status} size={52} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Link
                    to={`/users/${user._id}`}
                    className="text-text font-semibold text-[15px] hover:underline"
                  >
                    {user.displayName}
                  </Link>
                  <p className="text-muted text-xs mt-0.5">{user.email}</p>
                  {user.mutualFriends > 0 && (
                    <p className="text-primary text-xs mt-1 flex items-center gap-1">
                      👥 {user.mutualFriends} mutual friend{user.mutualFriends > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </div>
              {user.bio && (
                <p className="text-muted text-xs line-clamp-2 leading-relaxed">
                  {user.bio}
                </p>
              )}
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <ActionBtn
                  variant="primary"
                  onClick={() => sendMut.mutate(user._id)}
                  disabled={sendMut.isPending}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  ＋ Connect
                </ActionBtn>
                <ActionBtn
                  variant="danger"
                  onClick={() => blockMut.mutate(user._id)}
                  disabled={blockMut.isPending}
                >
                  Block
                </ActionBtn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function BlockedSection() {
  const { data: blockedUsers = [], isLoading } = useQuery({
    queryKey: ['blockedUsers'],
    queryFn: getBlockedUsers,
  })
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  const unblockMut = useMutation({
    mutationFn: unblockUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] })
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      showToast('User unblocked')
    },
    onError: () => showToast('Failed to unblock user', 'error'),
  })

  if (isLoading) return <Skeleton />
  if (!blockedUsers.length)
    return <EmptyState icon="🔓" title="No blocked users" subtitle="You haven't blocked anyone" />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {blockedUsers.map((user) => (
        <div key={user._id} style={{ ...cardStyle, opacity: 0.85 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
            <Avatar src={user.avatar} name={user.displayName} size={44} />
            <div>
              <p className="text-text font-semibold text-[15px]">{user.displayName}</p>
              <p className="text-muted text-xs mt-0.5">{user.email}</p>
              <p className="text-red-500 text-xs mt-1">🚫 Blocked</p>
            </div>
          </div>
          <ActionBtn
            variant="ghost"
            onClick={() => unblockMut.mutate(user._id)}
            disabled={unblockMut.isPending}
          >
            Unblock
          </ActionBtn>
        </div>
      ))}
    </div>
  )
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const cardStyle = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 16,
  padding: '18px 20px',
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  transition: 'background 0.2s, border-color 0.2s',
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'friends', label: 'My Friends', icon: '👥' },
  { id: 'requests', label: 'Requests', icon: '📬' },
  { id: 'discover', label: 'Discover', icon: '✨' },
  { id: 'blocked', label: 'Blocked', icon: '🚫' },
]

export default function FriendsHubPage() {
  const [activeTab, setActiveTab] = useState('friends')
  const { data: friends = [] } = useFriends()
  // ✅ Use query hook for request count in header
  const { data: requests = [] } = useFriendRequestsQuery()

  return (
    <div className="relative min-h-full w-full max-w-7xl mx-auto overflow-hidden text-text p-3 sm:p-6 lg:p-8 animate-in fade-in duration-300">

      {/* Animated background blobs */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-[200px] -top-[200px] h-[600px] w-[600px] rounded-full bg-primary/10 blur-[120px]" />
        <div className="absolute -bottom-[100px] -right-[100px] h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto w-full">

        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="mb-1.5 sm:mb-2 bg-gradient-to-r from-primary to-primaryHover bg-clip-text text-2xl sm:text-4xl font-extrabold tracking-tight text-transparent">
            Friends Hub
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            {friends.length > 0
              ? `You have ${friends.length} friend${friends.length > 1 ? 's' : ''}`
              : 'Grow your network'}
            {requests.length > 0 && ` · ${requests.length} pending request${requests.length > 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Tab Bar */}
        <div className="mb-6 sm:mb-8 flex gap-1.5 sm:gap-2 overflow-x-auto rounded-2xl bg-surface2 p-1.5 scrollbar-none">
          {TABS.map((tab) => {
            const badge = tab.id === 'requests' && requests.length > 0 ? requests.length : null
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-1 min-w-[90px] sm:min-w-[120px] items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-xl px-2.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-primary to-primaryHover text-white shadow-md shadow-primary/20'
                    : 'bg-transparent text-muted hover:bg-surface hover:text-text'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {badge && (
                  <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-red-500 text-[10px] sm:text-[11px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        <div className="animate-fadeIn">
          {activeTab === 'friends' && <MyFriendsSection />}
          {activeTab === 'requests' && <RequestsSection />}
          {activeTab === 'discover' && <DiscoverSection />}
          {activeTab === 'blocked' && <BlockedSection />}
        </div>
      </div>
    </div>
  )
}