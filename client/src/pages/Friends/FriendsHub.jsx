import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useFriends } from '@/features/friends/hooks/useFriends'
import { useFriendRequests } from '@/features/friends/hooks/useFriendRequests'
import { useRecommendations } from '@/features/friends/hooks/useRecommendations'
import { useSearchUsers } from '@/features/friends/hooks/useSearchUsers'
import {
  sendFriendRequest,
  acceptRequest,
  rejectRequest,
  removeFriend,
  blockUser,
  getBlockedUsers,
  unblockUser,
} from '@/features/friends/api/friends'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/context/ToastContext'

// ─── helpers ────────────────────────────────────────────────────────────────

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
    primary: { background: 'linear-gradient(135deg, #8b5cf6, #6366f1)', color: '#fff' },
    danger: { background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' },
    ghost: { background: 'rgba(255,255,255,0.07)', color: '#a1a1aa', border: '1px solid rgba(255,255,255,0.1)' },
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
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>{icon}</div>
      <h3 style={{ color: '#e4e4e7', fontSize: 20, fontWeight: 600, marginBottom: 8 }}>{title}</h3>
      <p style={{ color: '#71717a', fontSize: 14, marginBottom: 24 }}>{subtitle}</p>
      {action}
    </div>
  )
}

function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 16,
            height: 80,
            animation: 'pulse 1.5s ease-in-out infinite',
          }}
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
      queryClient.invalidateQueries(['friends'])
      showToast('Friend removed')
    },
    onError: () => showToast('Failed to remove friend', 'error'),
  })

  const blockMut = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      queryClient.invalidateQueries(['friends'])
      queryClient.invalidateQueries(['blockedUsers'])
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
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
      {friends.map((friend) => (
        <div key={friend._id} style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
            <Avatar src={friend.avatar} name={friend.displayName} status={friend.status} />
            <div style={{ minWidth: 0 }}>
              <Link
                to={`/users/${friend._id}`}
                style={{ color: '#e4e4e7', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}
              >
                {friend.displayName}
              </Link>
              <p style={{ color: '#71717a', fontSize: 12, marginTop: 2, textTransform: 'capitalize' }}>
                {friend.status || 'offline'}
              </p>
              {friend.bio && (
                <p style={{ color: '#a1a1aa', fontSize: 12, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
                  {friend.bio}
                </p>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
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
  const { data: requests = [], isLoading } = useFriendRequests()
  const { showToast } = useToast()
  const queryClient = useQueryClient()

  const acceptMut = useMutation({
    mutationFn: acceptRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['friend-requests'])
      queryClient.invalidateQueries(['friends'])
      showToast('Friend request accepted! 🎉')
    },
    onError: () => showToast('Failed to accept request', 'error'),
  })

  const rejectMut = useMutation({
    mutationFn: rejectRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['friend-requests'])
      showToast('Request declined')
    },
    onError: () => showToast('Failed to decline request', 'error'),
  })

  if (isLoading) return <Skeleton />
  if (!requests.length)
    return <EmptyState icon="📬" title="No pending requests" subtitle="You're all caught up!" />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {requests.map((req) => (
        <div key={req._id} style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
            <Avatar src={req.requester?.avatar} name={req.requester?.displayName} />
            <div>
              <p style={{ color: '#e4e4e7', fontWeight: 600, fontSize: 15 }}>{req.requester?.displayName}</p>
              <p style={{ color: '#71717a', fontSize: 12, marginTop: 2 }}>{req.requester?.email}</p>
              <p style={{ color: '#8b5cf6', fontSize: 11, marginTop: 4 }}>Wants to connect with you</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <ActionBtn
              variant="success"
              onClick={() => acceptMut.mutate(req._id)}
              disabled={acceptMut.isPending}
            >
              ✓ Accept
            </ActionBtn>
            <ActionBtn
              variant="danger"
              onClick={() => rejectMut.mutate(req._id)}
              disabled={rejectMut.isPending}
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
      queryClient.invalidateQueries(['friend-recommendations'])
      showToast('Friend request sent! 🚀')
    },
    onError: (err) => showToast(err.response?.data?.message || 'Failed to send request', 'error'),
  })

  const blockMut = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      queryClient.invalidateQueries(['friend-recommendations'])
      queryClient.invalidateQueries(['search-users'])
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
        <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: '#71717a', fontSize: 18 }}>🔍</span>
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or email…"
          style={{
            width: '100%',
            padding: '14px 16px 14px 48px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 12,
            color: '#e4e4e7',
            fontSize: 15,
            outline: 'none',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s',
          }}
          onFocus={(e) => (e.target.style.borderColor = '#8b5cf6')}
          onBlur={(e) => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')}
        />
      </div>

      <h3 style={{ color: '#a1a1aa', fontSize: 13, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 16 }}>
        {isSearchMode ? `Search Results` : '✨ People You May Know'}
      </h3>

      {loading && <Skeleton />}

      {!loading && displayUsers.length === 0 && (
        <EmptyState
          icon={isSearchMode ? '🔍' : '🌐'}
          title={isSearchMode ? 'No users found' : 'No suggestions right now'}
          subtitle={isSearchMode ? 'Try a different name or email' : 'Add some friends first and we\'ll suggest people you might know'}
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
                    style={{ color: '#e4e4e7', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}
                  >
                    {user.displayName}
                  </Link>
                  <p style={{ color: '#71717a', fontSize: 12, marginTop: 2 }}>{user.email}</p>
                  {user.mutualFriends > 0 && (
                    <p style={{ color: '#8b5cf6', fontSize: 12, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      👥 {user.mutualFriends} mutual friend{user.mutualFriends > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </div>
              {user.bio && (
                <p style={{ color: '#71717a', fontSize: 13, lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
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
      queryClient.invalidateQueries(['blockedUsers'])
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
              <p style={{ color: '#e4e4e7', fontWeight: 600, fontSize: 15 }}>{user.displayName}</p>
              <p style={{ color: '#71717a', fontSize: 12 }}>{user.email}</p>
              <p style={{ color: '#ef4444', fontSize: 11, marginTop: 4 }}>🚫 Blocked</p>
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
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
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
  const { data: requests = [] } = useFriendRequests()

  return (
    <div style={{ minHeight: '100vh', background: '#0f0f1a', color: '#e4e4e7', fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Animated background blobs */}
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -200, left: -200, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)' }} />
        <div style={{ position: 'absolute', bottom: -100, right: -100, width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 70%)' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 36 }}>
          <h1 style={{ fontSize: 32, fontWeight: 800, background: 'linear-gradient(135deg, #a78bfa, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 6 }}>
            Friends Hub
          </h1>
          <p style={{ color: '#71717a', fontSize: 15 }}>
            {friends.length > 0 ? `You have ${friends.length} friend${friends.length > 1 ? 's' : ''}` : 'Grow your network'}
            {requests.length > 0 && ` · ${requests.length} pending request${requests.length > 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Tab Bar */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 32, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 6, overflowX: 'auto' }}>
          {TABS.map((tab) => {
            const badge = tab.id === 'requests' && requests.length > 0 ? requests.length : null
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1,
                  minWidth: 100,
                  padding: '10px 16px',
                  borderRadius: 10,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 14,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  position: 'relative',
                  background: activeTab === tab.id
                    ? 'linear-gradient(135deg, #8b5cf6, #6366f1)'
                    : 'transparent',
                  color: activeTab === tab.id ? '#fff' : '#71717a',
                }}
              >
                {tab.icon} {tab.label}
                {badge && (
                  <span style={{ background: '#ef4444', color: '#fff', borderRadius: '50%', width: 20, height: 20, fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'friends' && <MyFriendsSection />}
          {activeTab === 'requests' && <RequestsSection />}
          {activeTab === 'discover' && <DiscoverSection />}
          {activeTab === 'blocked' && <BlockedSection />}
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.7; }
        }
        input::placeholder { color: #52525b; }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  )
}
