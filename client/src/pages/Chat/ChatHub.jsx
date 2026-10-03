import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Link, Outlet, useParams, useNavigate } from 'react-router-dom';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import { useEncryption } from '@/hooks/useEncryption';
import Spinner from '@/components/ui/Spinner';
import {
  Search,
  MoreVertical,
  Plus,
  Check,
  Hash,
  Users,
  User,
  UserPlus,
  Settings,
  CheckCheck,
  MessageSquare
} from 'lucide-react';

import CreateGroupModal from '@/features/chat/components/CreateGroupModal';
import BlindSearch from '@/features/chat/components/BlindSearch';

export default function ChatHub() {
  const { data: conversations = [], isLoading, isError } = useConversations();
  const { user: currentUser } = useAuth();
  const { privateKey: userPrivateKey } = useEncryption();
  const { conversationId, workspaceId } = useParams();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'unread' | 'group'
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBlindSearchOpen, setIsBlindSearchOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  // Ctrl+K → open blind search modal
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsBlindSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const closeBlindSearch = useCallback(() => setIsBlindSearchOpen(false), []);

  // Helper to check if conversation is unread for current user
  const isUnreadConv = useCallback((conv) => {
    const myParticipant = conv.participants?.find(
      p => (p.user?._id?.toString() || p.user?.toString()) === currentUser?.id
    );
    if (!conv.lastMessage || !conv.lastMessage.createdAt) return false;
    if (!myParticipant?.lastSeen) return true;
    return new Date(myParticipant.lastSeen) < new Date(conv.lastMessage.createdAt);
  }, [currentUser?.id]);

  // Base list filtered by search query
  const searchFilteredConversations = useMemo(() => {
    return conversations.filter(conv => {
      let name = conv.groupName || '';
      if (!name && conv.type === 'direct') {
        const other = conv.participants?.find(
          p => (p.user?._id?.toString() || p.user?.toString()) !== currentUser?.id
        );
        name = other?.user?.displayName || other?.user?.email || 'Unknown';
      }
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [conversations, searchQuery, currentUser]);

  // Real computed counts for pills based on current search query
  const counts = useMemo(() => {
    return {
      all: searchFilteredConversations.length,
      unread: searchFilteredConversations.filter(isUnreadConv).length,
      group: searchFilteredConversations.filter(c => c.type === 'group').length,
      favorites: searchFilteredConversations.filter(c => c.favoritedBy?.includes(currentUser?.id)).length
    };
  }, [searchFilteredConversations, isUnreadConv, currentUser?.id]);

  // Final filtered list applying the active filter pill
  const filteredConversations = useMemo(() => {
    return searchFilteredConversations.filter(conv => {
      if (activeFilter === 'unread') {
        return isUnreadConv(conv);
      }
      if (activeFilter === 'group') {
        return conv.type === 'group';
      }
      if (activeFilter === 'favorites') {
        return conv.favoritedBy?.includes(currentUser?.id);
      }
      return true; // 'all'
    });
  }, [searchFilteredConversations, activeFilter, isUnreadConv, currentUser?.id]);

  if (isLoading) return <Spinner />;
  if (isError) return <div className="text-red-400 p-8 text-center bg-red-400/10 m-4 rounded-xl">Failed to load conversations.</div>;

  return (
    <div className="flex h-full w-full flex-1 min-h-0 bg-transparent overflow-hidden text-text">
      
      {/* Left Sidebar */}
      <div className={`w-full md:w-[380px] lg:w-[400px] flex-shrink-0 flex flex-col border-r border-border/60 bg-surface/50 dark:bg-surface2/50 backdrop-blur-xl h-full transition-colors duration-200 ${conversationId ? 'hidden md:flex' : 'flex'}`}>
        
        {/* 1. Header with working 3-dot dropdown menu + Blind Search trigger */}
        <div className="flex justify-between items-center px-4 py-3 h-[60px] shrink-0 relative border-b border-border/50 bg-surface/35 dark:bg-surface2/35 backdrop-blur-lg">
          <h1 className="text-xl font-bold tracking-tight text-text">Chats</h1>
          <div className="flex items-center gap-2 text-muted relative" ref={menuRef}>
            {/* Ctrl+K — Blind Search shortcut button */}
            <button
              onClick={() => setIsBlindSearchOpen(true)}
              title="Global Search (Ctrl+K)"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-muted hover:text-text bg-surface2/60 dark:bg-surface/60 hover:bg-surface2 dark:hover:bg-surface transition-colors border border-border"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:flex items-center gap-0.5 text-[10px] font-mono opacity-60">
                <span>⌃</span><span>K</span>
              </kbd>
            </button>
            <button
              onClick={() => setIsCreateGroupOpen(true)}
              title="New conversation"
              aria-label="New conversation"
              className="p-2 rounded-xl text-muted hover:text-[var(--pulse-primary-hover)] hover:bg-surface2 dark:hover:bg-surface transition-colors cursor-pointer"
            >
              <Plus className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Chat menu options"
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isMenuOpen ? 'text-text bg-surface2 dark:bg-surface' : 'text-muted hover:text-text hover:bg-surface2 dark:hover:bg-surface'
              }`}
              title="Menu"
            >
              <MoreVertical className="h-5 w-5" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div className="absolute right-0 top-11 w-56 bg-surface dark:bg-surface2 rounded-2xl shadow-xl py-2 z-50 border border-border animate-in fade-in zoom-in-95 duration-100">
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsCreateGroupOpen(true);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-text hover:bg-surface2 dark:hover:bg-surface transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span>New group</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate('/friends');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-text hover:bg-surface2 dark:hover:bg-surface transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4 text-muted" />
                  <span>Find friends / Start chat</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setActiveFilter('unread');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-text hover:bg-surface2 dark:hover:bg-surface transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <CheckCheck className="h-4 w-4 text-muted" />
                  <span>Filter unread ({counts.unread})</span>
                </button>

                <div className="my-1 border-t border-border" />

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-text hover:bg-surface2 dark:hover:bg-surface transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <Settings className="h-4 w-4 text-muted" />
                  <span>Settings</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2. Search */}
        <div className="px-4 py-3 shrink-0">
          <div className="flex items-center bg-surface2/80 dark:bg-surface/80 rounded-xl px-3.5 py-2 gap-2.5 border border-border focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
            <Search className="h-4 w-4 text-muted shrink-0" />
            <input
              type="text"
              placeholder="Search or start a new chat"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-text placeholder:text-muted outline-none text-sm font-normal"
            />
          </div>
        </div>

        {/* 3. Filter Pills */}
        <div className="flex gap-1.5 px-4 pb-3 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap flex items-center gap-1.5 border transition-all cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border-[var(--pulse-primary)]/30 font-semibold shadow-2xs'
                : 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border-[var(--pulse-border-subtle)] hover:text-[var(--pulse-text)] font-medium'
            }`}
          >
            All{counts.all > 0 && <span className={`text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full ${
              activeFilter === 'all' ? 'bg-[var(--pulse-primary)] text-white' : 'bg-[var(--pulse-surface)] text-[var(--pulse-text-muted)]'
            }`}>{counts.all}</span>}
          </button>

          <button
            onClick={() => setActiveFilter('unread')}
            className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap flex items-center gap-1.5 border transition-all cursor-pointer ${
              activeFilter === 'unread'
                ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border-[var(--pulse-primary)]/30 font-semibold shadow-2xs'
                : 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border-[var(--pulse-border-subtle)] hover:text-[var(--pulse-text)] font-medium'
            }`}
          >
            Unread{counts.unread > 0 && <span className={`text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full ${
              activeFilter === 'unread' ? 'bg-[var(--pulse-primary)] text-white' : 'bg-[var(--pulse-surface)] text-[var(--pulse-text-muted)]'
            }`}>{counts.unread}</span>}
          </button>

          <button
            onClick={() => setActiveFilter('group')}
            className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap flex items-center gap-1.5 border transition-all cursor-pointer ${
              activeFilter === 'group'
                ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border-[var(--pulse-primary)]/30 font-semibold shadow-2xs'
                : 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border-[var(--pulse-border-subtle)] hover:text-[var(--pulse-text)] font-medium'
            }`}
          >
            Groups{counts.group > 0 && <span className={`text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full ${
              activeFilter === 'group' ? 'bg-[var(--pulse-primary)] text-white' : 'bg-[var(--pulse-surface)] text-[var(--pulse-text-muted)]'
            }`}>{counts.group}</span>}
          </button>

          <button
            onClick={() => setActiveFilter('favorites')}
            className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap flex items-center gap-1.5 border transition-all cursor-pointer ${
              activeFilter === 'favorites'
                ? 'bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border-[var(--pulse-primary)]/30 font-semibold shadow-2xs'
                : 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border-[var(--pulse-border-subtle)] hover:text-[var(--pulse-text)] font-medium'
            }`}
          >
            Favorites{counts.favorites > 0 && <span className={`text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full ${
              activeFilter === 'favorites' ? 'bg-[var(--pulse-primary)] text-white' : 'bg-[var(--pulse-surface)] text-[var(--pulse-text-muted)]'
            }`}>{counts.favorites}</span>}
          </button>

        </div>

        {/* 4. Flat Chat List */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted space-y-3 p-6 text-center">
              <div className="bg-surface2 dark:bg-surface p-4 rounded-2xl border border-border">
                <MessageSquare className="h-8 w-8 text-muted" />
              </div>
              <div>
                <p className="text-sm font-semibold text-text">No chats yet</p>
                <p className="text-xs text-muted mt-1">{searchQuery ? 'Try a different name' : 'Start a conversation to get going'}</p>
              </div>
              {!searchQuery && (
                <button
                  onClick={() => navigate('/friends')}
                  className="mt-1 px-4 py-2 rounded-xl bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary-hover)] text-xs font-semibold hover:bg-[var(--pulse-primary)]/20 transition-colors border border-[var(--pulse-primary)]/20"
                >
                  + New chat
                </button>
              )}
            </div>
          ) : (
            filteredConversations.map((conv) => {
              let name = 'Unknown';
              let avatarContent = null;
              let isGroup = conv.type === 'group';

              if (isGroup) {
                name = conv.groupName || 'Group';
                avatarContent = conv.groupAvatar ? (
                  <img src={conv.groupAvatar} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <Hash className="h-5 w-5 text-text opacity-80" />
                );
              } else {
                const other = conv.participants?.find(
                  (p) => p.user?._id?.toString() !== currentUser?.id
                );
                if (other?.user) {
                  name = other.user.displayName || other.user.email || 'Unknown';
                  avatarContent = other.user.avatar ? (
                    <img src={other.user.avatar} alt={name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-text text-sm font-semibold">{name[0].toUpperCase()}</span>
                  );
                }
              }

              // Strict real read-status logic.
              const otherParticipant = conv.participants?.find(
                (p) => p.user?._id?.toString() !== currentUser?.id
              );
              const isRead = otherParticipant?.lastSeen && conv.lastMessage?.createdAt
                ? new Date(otherParticipant.lastSeen) >= new Date(conv.lastMessage.createdAt)
                : false;

              const lastMessageText = conv.lastMessage?.text || 'No messages yet';
              const lastMessageTime = conv.lastMessage?.createdAt || conv.updatedAt;
              const formattedTime = lastMessageTime 
                ? new Date(lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : '';

              const isActive = conv._id === conversationId;

              return (
                <Link
                  key={conv._id}
                  to={isGroup ? `/chat/group/${conv._id}` : `/chat/${conv._id}`}
                  className={`flex items-center gap-3.5 px-4 py-3 transition-all cursor-pointer border-b border-border/40 ${
                    isActive ? 'bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'hover:bg-surface2/60 dark:hover:bg-surface/60 text-text'
                  }`}
                >
                  {/* Avatar */}
                  <div className="h-11 w-11 rounded-2xl bg-surface2 dark:bg-surface border border-border/60 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                    {avatarContent}
                  </div>
                  
                  {/* Name & Message Area */}
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4 className="text-sm font-semibold truncate text-text">
                        {name}
                      </h4>
                      <span className="text-muted text-[11px] flex-shrink-0 ml-2">
                        {formattedTime}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <p className="text-muted text-xs truncate pr-2">
                        {lastMessageText}
                      </p>
                      {/* Read status check */}
                      {isRead && (
                        <Check className="text-emerald-600 dark:text-emerald-400 h-4 w-4 ml-auto flex-shrink-0" />
                      )}
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>

        {/* 5. Bottom Profile (Real currentUser data) */}
        <div className="h-[60px] px-4 bg-surface/35 dark:bg-surface2/35 backdrop-blur-lg border-t border-border/50 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-9 w-9 rounded-xl bg-surface2 dark:bg-surface border border-border/60 flex-shrink-0 flex items-center justify-center overflow-hidden">
              {currentUser?.avatar ? (
                <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="h-4 w-4 text-muted" />
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-text text-sm font-semibold truncate">
                {currentUser?.displayName
                  ? currentUser.displayName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
                  : 'User'}
              </span>
              <span className="text-muted text-[11px] truncate">
                {currentUser?.status
                  ? currentUser.status.charAt(0).toUpperCase() + currentUser.status.slice(1)
                  : 'Online'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-1 text-muted">
            <Link to="/settings" className="p-2 rounded-lg hover:text-text hover:bg-surface2 dark:hover:bg-surface transition-colors" title="Settings">
              <MoreVertical className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Right Chat Area */}
      <div className={`flex-1 flex flex-col min-w-0 bg-transparent backdrop-blur-xs h-full border-l border-border/60 ${conversationId ? 'flex w-full' : 'hidden md:flex'}`}>
        <Outlet />
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
      />

      {/* Zero-Knowledge Blind Search Modal (Ctrl+K) */}
      {isBlindSearchOpen && (
        <BlindSearch
          workspaceId={workspaceId || null}
          userPrivateKey={userPrivateKey}
          onClose={closeBlindSearch}
        />
      )}
    </div>
  );
}