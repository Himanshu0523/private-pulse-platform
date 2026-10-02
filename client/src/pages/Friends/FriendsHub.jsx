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
import { Users, Inbox, UserPlus, ShieldOff, Search, Check, X, UserMinus, Ban } from 'lucide-react'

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
          className="rounded-full object-cover border-2 border-[var(--pulse-primary)]/30"
          style={{ width: size, height: size }}
        />
      ) : (
        <div
          className="rounded-full bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] flex items-center justify-center font-bold border-2 border-[var(--pulse-primary)]/30"
          style={{ width: size, height: size, fontSize: size * 0.35 }}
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
            border: '2px solid var(--pulse-surface)',
          }}
        />
      )}
    </div>
  )
}

function ActionBtn({ children, onClick, disabled, variant = 'primary', className = '' }) {
  const base = "px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed "
  const variants = {
    primary: "bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white shadow-2xs border-none",
    danger: "bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30",
    ghost: "bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-surface)] text-[var(--pulse-text-secondary)] border border-[var(--pulse-border-subtle)] hover:text-[var(--pulse-text)]",
    success: "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
  }

  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  )
}

function EmptyState({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="text-center py-12 sm:py-16 px-5 max-w-md mx-auto">
      <div className="h-14 w-14 rounded-2xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] flex items-center justify-center mx-auto mb-4 border border-[var(--pulse-primary)]/20 shadow-2xs">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-[var(--pulse-text)] text-lg font-bold mb-1.5">{title}</h3>
      <p className="text-[var(--pulse-text-secondary)] text-sm mb-6 leading-relaxed">{subtitle}</p>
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
          className="bg-[var(--pulse-surface)] rounded-2xl h-20 animate-pulse border border-[var(--pulse-border-subtle)]"
        />
      ))}
    </div>
  )
}

// ─── Sub-sections ────────────────────────────────────────────────────────────

function MyFriendsSection({ onNavigateDiscover }) {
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
        icon={Users}
        title="No connections yet"
        subtitle="Connect with teammates and friends to chat, video call, and collaborate in private."
        action={
          <button
            onClick={onNavigateDiscover}
            className="px-5 py-2.5 rounded-xl bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white font-semibold text-sm transition-all cursor-pointer shadow-md shadow-[var(--pulse-primary)]/20"
          >
            Find people to connect with
          </button>
        }
      />
    )

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
      {friends.map((friend) => (
        <div key={friend._id} className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-4 transition-all hover:border-[var(--pulse-primary)]/40 hover:shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Avatar src={friend.avatar} name={friend.displayName} status={friend.status} size={46} />
            <div className="min-w-0 flex-1">
              <Link
                to={`/users/${friend._id}`}
                className="text-[var(--pulse-text)] font-semibold text-sm sm:text-base hover:underline block truncate"
              >
                {friend.displayName}
              </Link>
              <p className="text-[var(--pulse-text-muted)] text-xs capitalize">
                {friend.status || 'offline'}
              </p>
              {friend.bio && (
                <p className="text-[var(--pulse-text-secondary)] text-xs mt-0.5 truncate">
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
              <UserMinus className="h-3.5 w-3.5" />
              Remove
            </ActionBtn>
            <ActionBtn
              variant="danger"
              onClick={() => blockMut.mutate(friend._id)}
              disabled={blockMut.isPending}
            >
              <Ban className="h-3.5 w-3.5" />
              Block
            </ActionBtn>
          </div>
        </div>
      ))}
    </div>
  )
}

function RequestsSection() {
  const { data: requests = [], isLoading } = useFriendRequestsQuery()
  const { acceptMutation, rejectMutation } = useFriendRequestsMutations()

  if (isLoading) return <Skeleton />
  if (!requests.length)
    return (
      <EmptyState
        icon={Inbox}
        title="No pending requests"
        subtitle="When someone sends you a connection request, it will appear here."
      />
    )

  return (
    <div className="flex flex-col gap-3">
      {requests.map((req) => (
        <div key={req._id} className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-4 transition-all hover:border-[var(--pulse-primary)]/40 hover:shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar src={req.requester?.avatar} name={req.requester?.displayName} size={46} />
            <div className="min-w-0 flex-1">
              <p className="text-[var(--pulse-text)] font-semibold text-sm sm:text-base truncate">{req.requester?.displayName}</p>
              <p className="text-[var(--pulse-text-muted)] text-xs mt-0.5 truncate">{req.requester?.email}</p>
              <p className="text-[var(--pulse-primary-hover)] text-xs mt-0.5 font-medium">Wants to connect with you</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <ActionBtn
              variant="success"
              onClick={() => acceptMutation.mutate(req._id)}
              disabled={acceptMutation.isPending}
            >
              <Check className="h-3.5 w-3.5" />
              Accept
            </ActionBtn>
            <ActionBtn
              variant="danger"
              onClick={() => rejectMutation.mutate(req._id)}
              disabled={rejectMutation.isPending}
            >
              <X className="h-3.5 w-3.5" />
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
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--pulse-text-muted)]" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or email…"
          className="w-full py-3 pr-4 pl-11 bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-xl text-[var(--pulse-text)] text-sm outline-none transition-colors focus:border-[var(--pulse-primary)] placeholder:text-[var(--pulse-text-muted)]"
        />
      </div>

      <h3 className="text-[var(--pulse-text-muted)] text-xs font-semibold tracking-wider uppercase mb-4">
        {isSearchMode ? `Search Results` : 'People you may know'}
      </h3>

      {loading && <Skeleton />}

      {!loading && displayUsers.length === 0 && (
        <EmptyState
          icon={isSearchMode ? Search : UserPlus}
          title={isSearchMode ? 'No users found' : 'No suggestions right now'}
          subtitle={isSearchMode ? 'Try a different name or email' : "Add a few connections to see recommended teammates here."}
        />
      )}

      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayUsers.map((user) => (
            <div key={user._id} className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-5 flex flex-col justify-between gap-4 transition-all hover:border-[var(--pulse-primary)]/40 hover:shadow-xs">
              <div className="flex items-center gap-3.5 w-full">
                <Avatar src={user.avatar} name={user.displayName} status={user.status} size={52} />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/users/${user._id}`}
                    className="text-[var(--pulse-text)] font-semibold text-base hover:underline truncate block"
                  >
                    {user.displayName}
                  </Link>
                  <p className="text-[var(--pulse-text-muted)] text-xs mt-0.5 truncate">{user.email}</p>
                  {user.mutualFriends > 0 && (
                    <p className="text-[var(--pulse-primary-hover)] text-xs mt-1 flex items-center gap-1 font-medium">
                      👥 {user.mutualFriends} mutual friend{user.mutualFriends > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </div>
              {user.bio && (
                <p className="text-[var(--pulse-text-secondary)] text-xs line-clamp-2 leading-relaxed">
                  {user.bio}
                </p>
              )}
              <div className="flex gap-2 w-full pt-2 border-t border-[var(--pulse-border-subtle)]">
                <ActionBtn
                  variant="primary"
                  onClick={() => sendMut.mutate(user._id)}
                  disabled={sendMut.isPending}
                  className="flex-1 justify-center"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Connect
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
    return (
      <EmptyState
        icon={ShieldOff}
        title="No blocked users"
        subtitle="People you block will appear here."
      />
    )

  return (
    <div className="flex flex-col gap-3">
      {blockedUsers.map((user) => (
        <div key={user._id} className="rounded-2xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-4 flex items-center justify-between gap-3 opacity-90">
          <div className="flex items-center gap-3.5 flex-1 min-w-0">
            <Avatar src={user.avatar} name={user.displayName} size={44} />
            <div className="min-w-0 flex-1">
              <p className="text-[var(--pulse-text)] font-semibold text-sm sm:text-base truncate">{user.displayName}</p>
              <p className="text-[var(--pulse-text-muted)] text-xs mt-0.5 truncate">{user.email}</p>
              <p className="text-red-500 text-xs mt-0.5 font-medium flex items-center gap-1">
                <Ban className="h-3 w-3" /> Blocked
              </p>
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

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'requests', label: 'Requests', icon: Inbox },
  { id: 'discover', label: 'Find people', icon: UserPlus },
  { id: 'blocked', label: 'Blocked', icon: ShieldOff },
]

export default function FriendsHubPage() {
  const [activeTab, setActiveTab] = useState('friends')
  const { data: friends = [] } = useFriends()
  const { data: requests = [] } = useFriendRequestsQuery()

  return (
    <div className="relative min-h-full w-full max-w-7xl mx-auto overflow-hidden text-[var(--pulse-text)] p-3 sm:p-6 lg:p-8 animate-in fade-in duration-300">

      <div className="relative z-10 mx-auto w-full">

        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="mb-1.5 sm:mb-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--pulse-text)]">
            Friends
          </h1>
          <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)]">
            {friends.length > 0
              ? `You're connected with ${friends.length} ${friends.length > 1 ? 'people' : 'person'}.`
              : 'Grow your network'}
            {requests.length > 0 && ` · ${requests.length} pending request${requests.length > 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Tab Bar */}
        <div className="mb-6 sm:mb-8 flex gap-1.5 sm:gap-2 overflow-x-auto rounded-2xl bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] p-1.5 scrollbar-none">
          {TABS.map((tab) => {
            const TabIcon = tab.icon
            const badge = tab.id === 'requests' && requests.length > 0 ? requests.length : null
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-1 min-w-[90px] sm:min-w-[120px] items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-xl px-2.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--pulse-primary)] text-white shadow-md shadow-[var(--pulse-primary)]/20'
                    : 'bg-transparent text-[var(--pulse-text-secondary)] hover:bg-[var(--pulse-surface-hover)] hover:text-[var(--pulse-text)]'
                }`}
              >
                <TabIcon className="h-4 w-4" />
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
          {activeTab === 'friends' && <MyFriendsSection onNavigateDiscover={() => setActiveTab('discover')} />}
          {activeTab === 'requests' && <RequestsSection />}
          {activeTab === 'discover' && <DiscoverSection />}
          {activeTab === 'blocked' && <BlockedSection />}
        </div>
      </div>
    </div>
  )
}